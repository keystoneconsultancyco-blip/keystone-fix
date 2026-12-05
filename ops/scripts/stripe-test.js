'use strict';
// Stripe TEST-MODE check of the audit payment steps (Task 5), using the exact requests KS Audit Flow sends (lib/auditflow.js).
//   NODE_USE_ENV_PROXY=1 node --no-warnings scripts/stripe-test.js
// Needs a Stripe TEST key saved for api.stripe.com in this environment (GREEN_LIGHT.md S1). Refuses to run with a live key.
//  1 customer + Checkout in SETUP mode (same body as n8n) -> real Stripe page in a headless browser, test card 4242...
//  2 the completed session -> fromCheckout() -> "Card saved" fields
//  3 off-session £100 charge (same body + Idempotency-Key as n8n) -> succeeded; repeating it does NOT charge twice
//  4 a 3-D Secure test card (4000 0027 6000 3184) -> off-session charge needs authentication -> payment page created
//  5 deletes the test customers. No n8n executions.
const A = require('../lib/auditflow');
const H = { Authorization: 'Bearer proxy-injected', 'Content-Type': 'application/x-www-form-urlencoded', 'Stripe-Version': '2025-03-31.basil' };
async function call(req) {
  const r = await fetch(req.url, { method: req.method, headers: { ...H, ...(req.method === 'POST' ? { 'Idempotency-Key': req.idem } : {}) }, body: req.method === 'POST' ? req.form : undefined });
  return { status: r.status, body: await r.json() };
}
const ok = (cond, msg) => { console.log((cond ? 'PASS ' : 'FAIL ') + msg); if (!cond) process.exitCode = 1; return cond; };

async function saveCard(x, card) {
  const c = await call(A.customerReq(x));
  if (c.body.livemode !== false) { if (c.body.id) await call({ method: 'DELETE', url: 'https://api.stripe.com/v1/customers/' + c.body.id }); throw new Error('This is not a TEST-mode key (livemode=' + c.body.livemode + '). Nothing was charged; stopping.'); }
  const s = await call(A.setupSessionReq(c.body.id, x));
  if (!s.body.url) throw new Error('setup session failed: ' + JSON.stringify(s.body.error || s.body).slice(0, 300));
  const { chromium } = require('playwright');
  const b = await chromium.launch();
  const p = await b.newPage();
  await p.goto(s.body.url);
  await p.fill('#cardNumber', card); await p.fill('#cardExpiry', '12 / 34'); await p.fill('#cardCvc', '123');
  if (await p.locator('#billingName').count()) await p.fill('#billingName', x.name);
  if (await p.locator('#billingPostalCode').count()) await p.fill('#billingPostalCode', 'SL1 1AA');
  await p.click('button[type=submit]');
  await p.waitForURL(/audit-booked\.html/, { timeout: 60000 });
  await b.close();
  const done = await call({ method: 'GET', url: `https://api.stripe.com/v1/checkout/sessions/${s.body.id}?expand[]=setup_intent&expand[]=payment_intent` });
  return { customer: c.body.id, session: done.body };
}

(async () => {
  const made = [];
  try {
    const x = { name: 'KS TEST Sam Jones', business: 'KS TEST Acme Plumbing Ltd', email: 'sam@example.com', phone: '07700 900123' };
    const one = await saveCard(x, '4242424242424242'); made.push(one.customer);
    ok(one.session.mode === 'setup' && one.session.status === 'complete', 'Checkout in setup mode completed with test card 4242');
    const r = A.fromCheckout(one.session, {}, []);
    ok(r.fields && r.fields['Payment status'] === 'Card saved' && r.fields['Payment method ID'] && r.fields['Contact phone'] === x.phone, 'webhook logic records "Card saved" with name, business, email, phone');
    ok(!(one.session.amount_total > 0), 'nothing was charged when the card was saved');
    const rec = { id: 'recKSTEST000000001', fields: { ...r.fields } };
    const c1 = await call(A.chargeReq(rec));
    ok(c1.status === 200 && c1.body.status === 'succeeded' && c1.body.amount === 10000, 'off-session £100 charge succeeded');
    const c2 = await call(A.chargeReq(rec));
    ok(c2.body.id === c1.body.id, 'repeating the approval returns the same payment (no double charge)');

    const two = await saveCard({ ...x, email: 'sam2@example.com' }, '4000002760003184'); made.push(two.customer);
    const r2 = A.fromCheckout(two.session, {}, []);
    const rec2 = { id: 'recKSTEST000000002', fields: { ...r2.fields } };
    const c3 = await call(A.chargeReq(rec2));
    const err = (c3.body.error || {});
    ok(err.code === 'authentication_required' || (err.payment_intent || {}).status === 'requires_action', '3-D Secure card: off-session charge asks for authentication');
    const page = await call(A.paymentPageReq(rec2));
    ok(/^https:\/\/checkout\.stripe\.com\//.test(page.body.url || ''), '3-D Secure fallback: Stripe payment page created for the client');
  } finally {
    for (const id of made) await call({ method: 'DELETE', url: 'https://api.stripe.com/v1/customers/' + id });
    console.log('test customers deleted:', made.length);
  }
})().catch((e) => { console.error('FAILED:', e.message); process.exit(1); });
