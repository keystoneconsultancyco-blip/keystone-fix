'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { build } = require('../scripts/build-workflows');
const { simulate } = require('../scripts/simulate');
const A = require('../lib/auditflow');
const AT = require('../config/airtable.json');
const wf = build({ write: false }).workflows['KS Audit Flow'];
const T = AT.tables;
const DAY = 864e5;
const NOW = Date.now();
const iso = (ms) => new Date(ms).toISOString();
// London time slots N days ahead at 10:00 / 14:00 (written the way Bilal would type them)
const slotLine = (days, hh) => { const d = new Date(NOW + days * DAY); return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')} ${hh}:00`; };

const SETTINGS = { agent_run_token: 'tok', audit_hook_token: 'hook', audit_payment_link_id: 'plink_audit', alert_email: 'keystoneconsultancy.co@gmail.com', sending_domain: 'keystoneconsultancyuk.co.uk', domain_status: 'Verified',
  sending_address: 'bilal.khan', client_contact_email: 'bilal.khan@keystoneconsultancyuk.co.uk', email_from: 'Bilal Khan | Keystone <bilal.khan@keystoneconsultancyuk.co.uk>', keystone_xero_tenant_id: 'tenant-1', agreement_approved: 'yes' };
const settingsRecs = (extra = {}) => Object.entries({ ...SETTINGS, ...extra }).map(([k, v]) => ({ id: 'r' + k, fields: { Setting: k, Value: v } }));
const rec = (fields) => ({ id: 'recAudit000000001', fields: { 'Business name': 'Acme Plumbing Ltd', 'Contact name': 'Sam Jones', 'Contact email': 'sam@acme-plumbing.co.uk', 'Client token': 'clienttoken123', 'Revenue band': '£1M–£3M', ...fields } });

function mocks({ intakes = [], S = {}, extra = {} } = {}) {
  const writes = [];
  const m = {
    'Read Airtable': (req) => ({ statusCode: 200, body: { records: req.url.includes(T.settings) ? settingsRecs(S) : intakes } }),
    'Stripe: read Airtable': (req) => ({ statusCode: 200, body: { records: req.url.includes(T.settings) ? settingsRecs(S) : intakes } }),
    'Free: read Airtable': (req) => ({ statusCode: 200, body: { records: req.url.includes(T.settings) ? settingsRecs(S) : intakes } }),
    'Page: read record': () => ({ statusCode: 200, body: { records: intakes } }),
    'Page: read settings': () => ({ statusCode: 200, body: { records: settingsRecs(S) } }),
    'Email sender settings': () => ({ statusCode: 200, body: { records: settingsRecs(S) } }),
    'Airtable write': (req) => { writes.push(req); return { statusCode: 200, body: {} }; },
    'Send email': (req) => { writes.push(req); return { statusCode: 200, body: { id: 'e' } }; },
    'Call webhook': (req) => { writes.push(req); return { statusCode: 200, body: {} }; },
    'Tell Bilal': () => ({ ok: true }),
    ...extra,
  };
  return { m, writes };
}
const emails = (x) => x.writes.filter((w) => w.url === 'https://api.resend.com/emails').map((w) => w.body);
const updates = (x, tbl = T.auditIntakes) => x.writes.filter((w) => w.url && w.url.includes(tbl) && w.method === 'PATCH').flatMap((w) => w.body.records);
const notices = (r) => r.calls.filter((c) => c.node === 'Tell Bilal').map((c) => c.req.text);
const event = (id = 'recAudit000000001', token = 'hook') => [{ headers: { 'content-type': 'application/json' }, body: { recordId: id, token } }];
const noGmail = (mail) => assert.ok(!/gmail/i.test(JSON.stringify({ from: mail.from, reply_to: mail.reply_to, html: mail.html, text: mail.text })), 'a gmail address was shown to the client');

test('slot parsing: UK time, readable formats, wrong weekday caught', () => {
  const now = Date.parse('2026-11-15T12:00:00Z');
  assert.equal(A.parseSlot('2026-11-18 10:00', now), '2026-11-18T10:00:00.000Z');
  assert.equal(A.parseSlot('18/6/2027 10:00', now), '2027-06-18T09:00:00.000Z', 'summer time');
  assert.equal(A.parseSlot('19 November at 2pm', now), '2026-11-19T14:00:00.000Z');
  const p = A.parseSlots('Tue 18 Nov 10:00\nThu 19 Nov 14:00\nsoon', now);
  assert.equal(p.slots.length, 1); assert.equal(p.errors.length, 2); assert.match(p.errors[0], /Wednesday/);
});

const CARD = { 'Payment status': 'Card saved', 'Stripe customer ID': 'cus_1', 'Payment method ID': 'pm_1' };

test('website booking: form -> Stripe customer -> Checkout in SETUP mode (card saved, nothing charged); honeypot and bad input', async () => {
  const seen = {};
  const x = mocks({ extra: {
    'Stripe: create customer': (req) => { seen.cust = req; return { statusCode: 200, body: { id: 'cus_9' } }; },
    'Stripe: create setup session': (req) => { seen.sess = req; return { statusCode: 200, body: { id: 'cs_9', url: 'https://checkout.stripe.com/c/pay/cs_9' } }; },
  } });
  const form = { name: 'Sam Jones', business: 'Acme Plumbing Ltd', email: 'Sam@Acme-Plumbing.co.uk', phone: '07700 900123', website: '' };
  const r = await simulate(wf, { start: 'Booking form', items: [{ body: JSON.stringify(form) }], mocks: x.m });
  assert.deepEqual(r.errors, []);
  assert.equal(JSON.parse(r.responses[0].body).url, 'https://checkout.stripe.com/c/pay/cs_9');
  const q = new URLSearchParams(seen.sess.body);
  assert.equal(q.get('mode'), 'setup'); assert.equal(q.get('customer'), 'cus_9'); assert.equal(q.get('currency'), 'gbp'); assert.equal(q.get('payment_method_types[0]'), 'card');
  assert.equal(q.get('metadata[business]'), 'Acme Plumbing Ltd'); assert.equal(q.get('metadata[phone]'), '07700 900123'); assert.equal(q.get('metadata[email]'), 'sam@acme-plumbing.co.uk');
  assert.ok(!q.get('line_items[0][price_data][unit_amount]'), 'setup mode: no amount, nothing charged');
  assert.equal(seen.sess.headers['Idempotency-Key'].length > 5, true);
  const bot = mocks();
  const rb = await simulate(wf, { start: 'Booking form', items: [{ body: { ...form, website: 'http://spam' } }], mocks: bot.m });
  assert.ok(!rb.ran.includes('Stripe: create customer')); assert.equal(JSON.parse(rb.responses[0].body).ok, true, 'bots get a fake success');
  const bad = await simulate(wf, { start: 'Booking form', items: [{ body: { ...form, phone: '12' } }], mocks: mocks().m });
  assert.match(JSON.parse(bad.responses[0].body).message, /phone number/);
});

test('Stripe webhook: saved card -> Audit Intakes "Card saved" with name, business, email, phone; Bilal alerted', async () => {
  const session = { object: 'checkout.session', id: 'cs_1', mode: 'setup', status: 'complete', customer: 'cus_1', metadata: { keystone: 'audit', name: 'Sam Jones', business: 'Acme Plumbing Ltd', email: 'sam@acme-plumbing.co.uk', phone: '07700 900123' },
    setup_intent: { id: 'seti_1', status: 'succeeded', payment_method: 'pm_1' } };
  const x = mocks({ extra: { 'Stripe: read object': (req) => { assert.match(req.url, /expand\[\]=setup_intent/); return { statusCode: 200, body: session }; } } });
  const r = await simulate(wf, { start: 'Stripe event', items: [{ body: { type: 'checkout.session.completed', data: { object: { id: 'cs_1' } } } }], mocks: x.m });
  assert.deepEqual(r.errors, []);
  const f = x.writes.find((w) => w.method === 'POST' && w.url.includes(T.auditIntakes)).body.records[0].fields;
  assert.equal(f['Payment status'], 'Card saved'); assert.equal(f['Stripe customer ID'], 'cus_1'); assert.equal(f['Payment method ID'], 'pm_1');
  assert.equal(f['Contact phone'], '07700 900123'); assert.equal(f['Business name'], 'Acme Plumbing Ltd'); assert.ok(f['Booking started at']);
  assert.match(notices(r)[0], /card saved, NOT charged[\s\S]*Phone: 07700 900123[\s\S]*Available slots/);
  const y = mocks({ extra: { 'Stripe: read object': () => ({ statusCode: 200, body: { ...session, metadata: {} } }) } });
  await simulate(wf, { start: 'Stripe event', items: [{ body: { type: 'checkout.session.completed', data: { object: { id: 'cs_1' } } } }], mocks: y.m });
  assert.equal(y.writes.length, 0, 'other checkouts are ignored');
});

test('free audit link: valid token -> "Free" booking (no Stripe); wrong token refused', async () => {
  const x = mocks({ S: { free_audit_token: 'freetok123' } });
  const r = await simulate(wf, { start: 'Free booking form', items: [{ body: { k: 'freetok123', name: 'Sam', business: 'Acme', email: 'sam@acme.co.uk', phone: '07700900123' } }], mocks: x.m });
  assert.deepEqual(r.errors, []);
  const f = x.writes.find((w) => w.method === 'POST' && w.url.includes(T.auditIntakes)).body.records[0].fields;
  assert.equal(f['Payment status'], 'Free'); assert.ok(!r.ran.some((n) => /^Stripe/.test(n)));
  const bad = await simulate(wf, { start: 'Free booking form', items: [{ body: { k: 'guess', name: 'Sam', business: 'Acme', email: 'sam@acme.co.uk', phone: '07700900123' } }], mocks: mocks({ S: { free_audit_token: 'freetok123' } }).m });
  assert.match(JSON.parse(bad.responses[0].body).message, /not valid/);
});

test('Bilal fills Available slots -> client emailed from The Keystone Team: card saved not charged, times; replies to bilal.khan@; no gmail', async () => {
  const x = mocks({ intakes: [rec({ ...CARD, Status: 'Card saved', 'Booking started at': iso(NOW - 3600e3), 'Available slots': `${slotLine(2, 10)}\n${slotLine(3, 14)}` })] });
  const r = await simulate(wf, { start: 'Airtable change', items: event(), mocks: x.m });
  assert.deepEqual(r.errors, []);
  const [mail] = emails(x);
  assert.equal(mail.from, 'The Keystone Team <team@keystoneconsultancyuk.co.uk>');
  assert.equal(mail.reply_to, 'bilal.khan@keystoneconsultancyuk.co.uk');
  assert.match(mail.text, /saved but not charged\. We only take the £100 once a date and time are confirmed/); assert.ok(!/record/i.test(mail.text + mail.html), 'no recording line');
  assert.match(mail.html, /ks-audit-pick\?r=recAudit000000001&amp;t=clienttoken123&amp;c=1&amp;s=0/);
  noGmail(mail);
  assert.ok(updates(x)[0].fields['Slots emailed at']);
  const y = mocks({ intakes: x.m['Read Airtable']({ url: '' }).body.records });
  await simulate(wf, { start: 'Airtable change', items: event(undefined, 'wrong'), mocks: y.m });
  assert.equal(y.writes.length, 0);
});

test('unreadable slots: nothing sent, Bilal told why', async () => {
  const x = mocks({ intakes: [rec({ ...CARD, 'Booking started at': iso(NOW), 'Available slots': 'sometime next week' })] });
  const r = await simulate(wf, { start: 'Airtable change', items: event(), mocks: x.m });
  assert.equal(emails(x).length, 0); assert.match(notices(r)[0], /not sent/);
});

test('client picks a time: confirmation page, then Confirmed time logged and Bilal gets a one-click YES', async () => {
  const r0 = rec({ ...CARD, 'Available slots': `${slotLine(2, 10)}\n${slotLine(3, 14)}`, 'Slots emailed at': iso(NOW) });
  const x = mocks({ intakes: [r0] });
  const g = await simulate(wf, { start: 'Pick page', items: [{ query: { r: r0.id, t: 'clienttoken123', c: '1', s: '1' } }], mocks: x.m });
  assert.deepEqual(g.errors, []); assert.match(g.responses[0].body, /Yes, book this time/); assert.equal(x.writes.length, 0, 'clicking a link changes nothing (link scanners)');
  const p = await simulate(wf, { start: 'Pick submit', items: [{ body: { r: r0.id, t: 'clienttoken123', c: '1', s: '1' } }], mocks: x.m });
  assert.deepEqual(p.errors, []);
  const f = updates(x)[0].fields;
  assert.ok(f['Confirmed time']); assert.ok(f['Confirmed time at']); assert.equal(f.Status, 'Time chosen');
  const n = p.calls.find((c) => c.node === 'Tell Bilal').req;
  assert.match(n.text, /YES charges their saved card £100 and books it/);
  assert.equal(n.approval.type, 'audit_confirm'); assert.equal(n.approval.action.webhook, 'https://keystoneconsultancy.app.n8n.cloud/webhook/ks-agent-audit-approve'); assert.equal(n.approval.action.body.recordId, r0.id);
  const bad = await simulate(wf, { start: 'Pick page', items: [{ query: { r: r0.id, t: 'guess', c: '1', s: '0' } }], mocks: mocks({ intakes: [r0] }).m });
  assert.match(bad.responses[0].body, /not valid/); assert.ok(!/gmail/.test(bad.responses[0].body));
});

const approveItems = (token = 'tok') => [{ headers: {}, body: { recordId: 'recAudit000000001', token, approvedByBilal: true } }];
test('one-click YES -> £100 charged off-session (idempotent), Google Meet (client not a Google attendee), invite + .ics + intake form, credit recorded', async () => {
  const start = A.parseSlot(slotLine(2, 10));
  let charge = null, meetReq = null;
  const x = mocks({ S: { agent_run_token: 'tok' }, intakes: [rec({ ...CARD, 'Confirmed time': 'x', 'Confirmed time at': start, 'Booking started at': iso(NOW - DAY) })], extra: {
    'Stripe: charge': (req) => { charge = req; return { statusCode: 200, body: { id: 'pi_7', status: 'succeeded' } }; },
    'Google Meet: call 1': (req) => { meetReq = req; return { statusCode: 200, body: { id: 'ev1', hangoutLink: 'https://meet.google.com/abc-defg-hij' } }; },
  } });
  const r = await simulate(wf, { start: 'Approve audit time', items: approveItems(), mocks: x.m });
  assert.deepEqual(r.errors, []);
  const q = new URLSearchParams(charge.body);
  assert.equal(q.get('amount'), '10000'); assert.equal(q.get('currency'), 'gbp'); assert.equal(q.get('customer'), 'cus_1'); assert.equal(q.get('payment_method'), 'pm_1');
  assert.equal(q.get('off_session'), 'true'); assert.equal(q.get('confirm'), 'true'); assert.equal(charge.headers['Idempotency-Key'], 'audit-charge-recAudit000000001');
  assert.match(meetReq.url, /sendUpdates=none/); assert.equal(meetReq.body.attendees, undefined);
  const f = updates(x)[0].fields;
  assert.equal(f['Payment status'], 'Paid'); assert.equal(f.Status, 'Call 1 booked'); assert.equal(f['Payment intent ID'], 'pi_7'); assert.match(f['Audit credit'], /^£100 paid .+credited against the setup fee if they go ahead within 30 days/);
  const [mail] = emails(x);
  noGmail(mail); assert.equal(mail.from, 'The Keystone Team <team@keystoneconsultancyuk.co.uk>');
  assert.match(mail.html, /ks-audit-prep\?r=recAudit000000001/); assert.match(mail.text, /meet\.google\.com/);
  const ics = Buffer.from(mail.attachments[0].content, 'base64').toString();
  assert.match(ics, /ORGANIZER;CN=Bilal Khan \(Keystone\):mailto:bilal\.khan@keystoneconsultancyuk\.co\.uk/); assert.ok(!/gmail/.test(ics));
  const wrong = mocks({ S: { agent_run_token: 'tok' }, intakes: x.m['Read Airtable']({ url: '' }).body.records });
  await simulate(wf, { start: 'Approve audit time', items: approveItems('nope'), mocks: wrong.m });
  assert.equal(wrong.writes.length, 0, 'a YES link without the right token does nothing');
});

test('bank wants 3-D Secure -> client emailed a Stripe payment page; paying it books the Meet', async () => {
  let page = null;
  const x = mocks({ S: { agent_run_token: 'tok' }, intakes: [rec({ ...CARD, 'Confirmed time at': A.parseSlot(slotLine(2, 10)) })], extra: {
    'Stripe: charge': () => ({ statusCode: 402, body: { error: { code: 'authentication_required', message: 'This payment requires authentication.' } } }),
    'Stripe: payment page': (req) => { page = new URLSearchParams(req.body); return { statusCode: 200, body: { url: 'https://checkout.stripe.com/c/pay/cs_pay' } }; },
  } });
  const r = await simulate(wf, { start: 'Approve audit time', items: approveItems(), mocks: x.m });
  assert.deepEqual(r.errors, []); assert.ok(!r.ran.includes('Google Meet: call 1'));
  assert.equal(page.get('mode'), 'payment'); assert.equal(page.get('line_items[0][price_data][unit_amount]'), '10000'); assert.equal(page.get('metadata[keystone_record]'), 'recAudit000000001');
  assert.match(emails(x)[0].text, /checkout\.stripe\.com\/c\/pay\/cs_pay/); assert.equal(updates(x)[0].fields['Payment status'], 'Payment needed');
  // the client pays -> Stripe webhook marks it Paid
  const paid = { object: 'checkout.session', id: 'cs_pay', mode: 'payment', status: 'complete', payment_status: 'paid', metadata: { keystone: 'audit', keystone_record: 'recAudit000000001' }, payment_intent: { id: 'pi_8', status: 'succeeded' } };
  const y = mocks({ intakes: [rec({ ...CARD, 'Payment status': 'Payment needed', Confirm: true })], extra: { 'Stripe: read object': () => ({ statusCode: 200, body: paid }) } });
  await simulate(wf, { start: 'Stripe event', items: [{ body: { type: 'checkout.session.completed', data: { object: { id: 'cs_pay' } } } }], mocks: y.m });
  const pf = updates(y)[0].fields; assert.equal(pf['Payment status'], 'Paid'); assert.match(pf['Audit credit'], /credited against the setup fee/);
  // next step books the Meet without charging again
  let charged = false;
  const z = mocks({ intakes: [rec({ ...CARD, 'Payment status': 'Paid', Confirm: true, 'Confirmed time at': A.parseSlot(slotLine(2, 10)) })], extra: { 'Stripe: charge': () => { charged = true; return {}; }, 'Google Meet: call 2': () => ({ statusCode: 200, body: { id: 'ev1', hangoutLink: 'https://meet.google.com/x' } }) } });
  await simulate(wf, { start: 'Every 2 hours, 09-19', items: [{}], mocks: z.m });
  assert.equal(charged, false); assert.equal(updates(z)[0].fields.Status, 'Call 1 booked');
});

test('card declined -> nothing booked, Bilal told', async () => {
  const x = mocks({ S: { agent_run_token: 'tok' }, intakes: [rec({ ...CARD, 'Confirmed time at': A.parseSlot(slotLine(2, 10)) })], extra: {
    'Stripe: charge': () => ({ statusCode: 402, body: { error: { code: 'card_declined', message: 'Your card was declined.' } } }),
  } });
  const r = await simulate(wf, { start: 'Approve audit time', items: approveItems(), mocks: x.m });
  assert.ok(!r.ran.includes('Google Meet: call 1')); assert.equal(emails(x).length, 0);
  assert.equal(updates(x)[0].fields['Payment status'], 'Payment failed'); assert.match(notices(r)[0], /Could not take the £100/);
});

test('free audit: YES books the Meet with no charge', async () => {
  let charged = false;
  const x = mocks({ S: { agent_run_token: 'tok' }, intakes: [rec({ 'Payment status': 'Free', 'Confirmed time at': A.parseSlot(slotLine(2, 10)) })], extra: {
    'Stripe: charge': () => { charged = true; return {}; }, 'Google Meet: call 2': () => ({ statusCode: 200, body: { id: 'ev1', hangoutLink: 'https://meet.google.com/free' } }) } });
  await simulate(wf, { start: 'Approve audit time', items: approveItems(), mocks: x.m });
  assert.equal(charged, false);
  const f = updates(x)[0].fields; assert.equal(f['Payment status'], 'Free - booked'); assert.equal(f.Status, 'Call 1 booked');
  assert.match(emails(x)[0].text, /Your audit is free/);
});

test('day 3 and day 5 chases, day 6: saved card removed and client told nothing was charged', async () => {
  const slots = `${slotLine(2, 10)}`;
  const d3 = mocks({ intakes: [rec({ ...CARD, 'Booking started at': iso(NOW - 3.2 * DAY), 'Available slots': slots, 'Slots emailed at': iso(NOW - 3 * DAY) })] });
  await simulate(wf, { start: 'Every 2 hours, 09-19', items: [{}], mocks: d3.m });
  assert.match(emails(d3)[0].subject, /pick a time/); assert.ok(updates(d3)[0].fields['Chase 1 sent at']);
  const d5 = mocks({ intakes: [rec({ ...CARD, 'Booking started at': iso(NOW - 5.1 * DAY), 'Available slots': slots, 'Slots emailed at': iso(NOW - 5 * DAY), 'Chase 1 sent at': iso(NOW - 2 * DAY), 'Confirmed time': 'Wed 18 Nov, 10:00' })] });
  const r5 = await simulate(wf, { start: 'Every 2 hours, 09-19', items: [{}], mocks: d5.m });
  assert.equal(emails(d5).length, 0, 'they picked a time: Bilal is chased, not the client'); assert.match(notices(r5)[0], /Say YES/);
  let detach = null;
  const d6 = mocks({ intakes: [rec({ ...CARD, 'Booking started at': iso(NOW - 6.1 * DAY), 'Chase 1 sent at': iso(NOW), 'Chase 2 sent at': iso(NOW) })], extra: { 'Stripe: call': (req) => { detach = req.url; return { statusCode: 200, body: { id: 'pm_1' } }; } } });
  await simulate(wf, { start: 'Every 2 hours, 09-19', items: [{}], mocks: d6.m });
  assert.match(detach, /payment_methods\/pm_1\/detach$/);
  assert.match(emails(d6)[0].text, /Nothing was charged/); assert.equal(updates(d6)[0].fields['Payment status'], 'Card removed');
  noGmail(emails(d6)[0]);
});

test('24h reminder for call 1, once', async () => {
  const x = mocks({ intakes: [rec({ 'Payment status': 'Paid', 'Call 1 at': iso(NOW + 25 * 3600e3), 'Call 1 Meet link': 'https://meet.google.com/x' })] });
  await simulate(wf, { start: 'Every 2 hours, 09-19', items: [{}], mocks: x.m });
  assert.match(emails(x)[0].subject, /^Tomorrow/); assert.equal(updates(x)[0].fields['Call 1 reminder sent'], true);
  assert.equal(emails(x)[0].from, 'Keystone Operations <operations@keystoneconsultancyuk.co.uk>');
});

test('Call 1 notes -> Opus -> PDF -> "Report ready" with the exact quote (multi-service discount, £100 credit)', async () => {
  const report = { summary: 'Too much admin.', findings: [{ area: 'invoicing', problem: 'Invoices typed by hand', evidence: '6 h/week x 52', hours_per_year: 312, gbp_per_year: 6137 }, { area: 'calls', problem: 'Missed calls', evidence: '5 a week', hours_per_year: 50, gbp_per_year: 9000 }],
    hours_lost_per_year: 362, money_lost_per_year_gbp: 60000, recommended_services: ['invoicing', 'phone'], why_these: 'Biggest losses.', quick_wins: ['Turn on Xero reminders'] };
  let attach = null;
  const x = mocks({ intakes: [rec({ 'Payment status': 'Paid', 'Call 1 at': iso(NOW - DAY), 'Call 1 notes': 'Invoices typed by hand, ~6h/week. Misses ~5 calls a week, avg job £400. 3 invoices 60+ days late.' })], extra: {
    'Claude: report': (req) => { assert.equal(req.body.model, 'claude-opus-5-5'); assert.match(req.body.messages[0].content, /Bilal's notes from Call 1:\nInvoices typed by hand/); assert.match(req.body.messages[0].content, /Admin hours per week/); return { statusCode: 200, body: { content: [{ type: 'text', text: JSON.stringify(report) }], usage: { input_tokens: 1000, output_tokens: 500 }, model: 'claude-opus-5-5' } }; },
    'Drive: create doc': (req) => { assert.match(req.contentType, /^multipart\/related; boundary=/); assert.match(req.body, /application\/vnd\.google-apps\.document/); return { statusCode: 200, body: { id: 'doc1' } }; },
    'Drive: export PDF': () => ({ __binary: { data: { data: Buffer.from('%PDF-1.4 test').toString('base64'), mimeType: 'application/pdf' } } }),
    'Airtable: attach PDF': (req) => { attach = req; return { statusCode: 200, body: { fields: { 'Report PDF': [{ url: 'https://dl.airtable.com/r.pdf' }] } } }; },
  } });
  const r = await simulate(wf, { start: 'Every 2 hours, 09-19', items: [{}], mocks: x.m });
  assert.deepEqual(r.errors, []);
  assert.match(attach.url, /content\.airtable\.com\/v0\/.+\/recAudit000000001\/Report%20PDF\/uploadAttachment/); assert.equal(Buffer.from(attach.body.file, 'base64').toString(), '%PDF-1.4 test');
  const f = updates(x)[0].fields;
  assert.equal(f.Status, 'Report ready');
  const q = JSON.parse(f['Report JSON']).quote;
  assert.equal(q.setup.total, 3000 * 0.9); assert.equal(q.setupAfterCredit, 2600); assert.equal(q.package.name, 'Growth'); assert.equal(q.package.price, 1500);
  assert.match(notices(r)[0], /setup £2,600 after the £100 credit/);
  assert.ok(x.writes.some((w) => w.url.includes(T.aiUsage)), 'AI cost logged');
});

test('Call 2: slots must be 3-7 days after Call 1; confirm -> Meet; report emailed 24h before with the PDF', async () => {
  const call1 = NOW - DAY;
  const base = { 'Payment status': 'Paid', 'Call 1 at': iso(call1), 'Call 1 notes': 'n', 'Report JSON': '{}', 'Report PDF': [{ url: 'https://dl.airtable.com/r.pdf' }], 'Approve report': true };
  const early = mocks({ intakes: [rec({ ...base, 'Call 2 slots': slotLine(1, 10) })] });
  const re = await simulate(wf, { start: 'Airtable change', items: event(), mocks: early.m });
  assert.equal(emails(early).length, 0); assert.match(notices(re)[0], /not 3-7 days after Call 1/);
  const ok = mocks({ intakes: [rec({ ...base, 'Call 2 slots': `${slotLine(3, 10)}\n${slotLine(4, 14)}` })] });
  await simulate(wf, { start: 'Airtable change', items: event(), mocks: ok.m });
  assert.match(emails(ok)[0].html, /c=2&amp;s=1/); assert.equal(updates(ok)[0].fields.Status, 'Call 2 offered');
  const start2 = A.parseSlot(slotLine(3, 10));
  const conf = mocks({ intakes: [rec({ ...base, 'Call 2 slots': slotLine(3, 10), 'Call 2 slots emailed at': iso(NOW), 'Call 2 confirmed at': start2, 'Confirm call 2': true })], extra: { 'Google Meet: call 2': () => ({ statusCode: 200, body: { id: 'ev2', hangoutLink: 'https://meet.google.com/two' } }) } });
  await simulate(wf, { start: 'Airtable change', items: event(), mocks: conf.m });
  assert.equal(updates(conf)[0].fields.Status, 'Call 2 booked');
  const send = mocks({ intakes: [rec({ ...base, 'Call 2 slots emailed at': iso(NOW), 'Call 2 event ID': 'ev2', 'Call 2 at': iso(NOW + 26 * 3600e3), 'Call 2 Meet link': 'https://meet.google.com/two' })] });
  await simulate(wf, { start: 'Every 2 hours, 09-19', items: [{}], mocks: send.m });
  const rep = emails(send)[0];
  assert.equal(rep.attachments[0].path, 'https://dl.airtable.com/r.pdf'); assert.ok(updates(send)[0].fields['Report sent at']); noGmail(rep);
});

test('Won -> agreement PDF + Xero setup invoice (setup minus £100) from Accounts; blocked until the agreement is approved', async () => {
  const quote = A.quoteFor(['invoicing', 'phone'], '£1M–£3M', 60000);
  const base = { 'Payment status': 'Paid', Outcome: 'Won', 'Report JSON': JSON.stringify({ findings: {}, quote }) };
  const blocked = mocks({ intakes: [rec(base)], S: { agreement_approved: 'no' } });
  const rb = await simulate(wf, { start: 'Airtable change', items: event(), mocks: blocked.m });
  assert.equal(emails(blocked).length, 0); assert.match(notices(rb)[0], /solicitor-checked/);
  let invoice = null;
  const x = mocks({ intakes: [rec(base)], extra: {
    'Drive: create doc': () => ({ statusCode: 200, body: { id: 'doc2' } }),
    'Drive: export PDF': () => ({ __binary: { data: { data: Buffer.from('%PDF agreement').toString('base64') } } }),
    'Airtable: attach PDF': () => ({ statusCode: 200, body: { fields: { 'Agreement PDF': [{ url: 'https://dl.airtable.com/a.pdf' }] } } }),
    'Xero: create invoice': (req) => { invoice = { ...req, tenantId: req.headers['xero-tenant-id'] }; return { statusCode: 200, body: { Invoices: [{ InvoiceID: 'inv-1', InvoiceNumber: 'INV-0042' }] } }; },
    'Xero: online invoice': () => ({ statusCode: 200, body: { OnlineInvoices: [{ OnlineInvoiceUrl: 'https://in.xero.com/abc' }] } }),
  } });
  const r = await simulate(wf, { start: 'Airtable change', items: event(), mocks: x.m });
  assert.deepEqual(r.errors, []);
  const total = invoice.body.Invoices[0].LineItems.reduce((s, l) => s + l.UnitAmount * l.Quantity, 0);
  assert.equal(total, 2600); assert.equal(invoice.tenantId, 'tenant-1');
  const [welcome, inv] = emails(x);
  assert.equal(welcome.from, 'Bilal Khan | Keystone <bilal.khan@keystoneconsultancyuk.co.uk>'); assert.equal(welcome.attachments[0].path, 'https://dl.airtable.com/a.pdf');
  assert.equal(inv.from, 'Keystone Accounts <accounts@keystoneconsultancyuk.co.uk>'); assert.match(inv.text, /£2,600/); assert.match(inv.text, /in\.xero\.com/);
  noGmail(welcome); noGmail(inv);
  assert.equal(updates(x)[0].fields.Status, 'Won');
});

test('Lost -> nurture only with consent', async () => {
  const yes = mocks({ intakes: [rec({ 'Payment status': 'Paid', Outcome: 'Lost', 'Marketing consent': true })] });
  await simulate(wf, { start: 'Airtable change', items: event(), mocks: yes.m });
  const up = yes.writes.find((w) => w.url.includes(T.prospects));
  assert.deepEqual(up.body.performUpsert, { fieldsToMergeOn: ['Email'] }); assert.equal(up.body.records[0].fields['Nurture status'], 'Active'); assert.equal(up.body.records[0].fields.Source, 'Audit');
  const no = mocks({ intakes: [rec({ 'Payment status': 'Paid', Outcome: 'Lost' })] });
  const r = await simulate(wf, { start: 'Airtable change', items: event(), mocks: no.m });
  assert.ok(!no.writes.some((w) => w.url.includes(T.prospects))); assert.match(notices(r)[0], /did not tick the consent box/);
});

test('intake form: only after payment (or free booking); answers saved to Audit Intakes', async () => {
  const r0 = rec({ 'Payment status': 'Paid' });
  const x = mocks({ intakes: [r0] });
  const g = await simulate(wf, { start: 'Prep page', items: [{ query: { r: r0.id, t: 'clienttoken123' } }], mocks: x.m });
  assert.match(g.responses[0].body, /top 3 manual tasks/i);
  const p = await simulate(wf, { start: 'Prep submit', items: [{ body: { r: r0.id, t: 'clienttoken123', tools: 'Xero, Tradify', team: '12', band: '£1M–£3M', tasks: 'invoices\nquotes\nchasing', hours: '15', consent: '1' } }], mocks: x.m });
  assert.deepEqual(p.errors, []);
  const f = updates(x)[0].fields;
  assert.equal(f['Admin hours per week'], 15); assert.equal(f['Marketing consent'], true); assert.ok(f['Intake form done at']); assert.equal(f['Revenue band'], '£1M–£3M');
  const held = await simulate(wf, { start: 'Prep page', items: [{ query: { r: r0.id, t: 'clienttoken123' } }], mocks: mocks({ intakes: [rec({ 'Payment status': 'Card saved' })] }).m });
  assert.match(held.responses[0].body, /opens once your call is confirmed/);
});
