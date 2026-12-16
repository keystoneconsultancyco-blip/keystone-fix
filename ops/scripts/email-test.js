'use strict';
// One real test email through n8n's Resend credential ("Header Auth account 2"), using 1 n8n execution.
// Use after rotating the Resend key (GREEN_LIGHT.md): it proves the NEW key in n8n can send.
//   NODE_USE_ENV_PROXY=1 node --no-warnings scripts/email-test.js [to] [from]
// It creates a temporary workflow, switches it on, calls it once, switches it off and deletes it.
// Default: to = keystoneconsultancy.co@gmail.com, from = Keystone Operations on the verified domain (verified 7 Dec).
// Before verification it only worked with: scripts/email-test.js <Resend account inbox> "Keystone <onboarding@resend.dev>"
const n = require('./n8n');
const { n8nKey } = require('./secrets');
const N8N = 'https://keystoneconsultancy.app.n8n.cloud';
const api = async (method, p, body) => { const r = await fetch(N8N + '/api/v1' + p, { method, headers: { 'X-N8N-API-KEY': n8nKey(), 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined }); return { status: r.status, body: await r.json().catch(() => ({})) }; };

(async () => {
  const to = process.argv[2] || 'keystoneconsultancy.co@gmail.com';
  const from = process.argv[3] || 'Keystone Operations <operations@keystoneconsultancyuk.co.uk>'; // domain verified 7 Dec
  const path = 'ks-test-email-' + Math.random().toString(36).slice(2, 10);
  const wf = n.workflow('KS Test - Resend key check', [
    n.webhook('Run', path, { respond: 'lastNode' }),
    n.code('Email', `return [{ json: { req: { url: 'https://api.resend.com/emails', body: { from: ${JSON.stringify(from)}, to: [${JSON.stringify(to)}], subject: 'Keystone: Resend key check ' + new Date().toISOString().slice(0, 16), text: 'If you can read this, the Resend key in n8n works.' } } } }];`),
    n.http('Send', 'resend'),
  ], [['Run', 'Email'], ['Email', 'Send']], { errorWorkflow: false, tags: ['keystone', 'test'] });
  const creds = (await api('GET', '/credentials?limit=100')).body.data || [];
  for (const nd of wf.nodes) for (const [type, c] of Object.entries(nd.credentials || {})) c.id = (creds.find((x) => x.type === type && x.name === c.name) || {}).id;
  const created = await api('POST', '/workflows', { name: wf.name, nodes: wf.nodes, connections: wf.connections, settings: { executionOrder: 'v1' } });
  if (!created.body.id) throw new Error('could not create the test workflow: ' + JSON.stringify(created.body).slice(0, 300));
  const id = created.body.id;
  try {
    const a = await api('POST', `/workflows/${id}/activate`);
    if (!a.body.active) throw new Error('could not switch the test workflow on: ' + JSON.stringify(a.body).slice(0, 300));
    await new Promise((r) => setTimeout(r, 1500));
    const r = await fetch(`${N8N}/webhook/${path}`, { method: 'POST' });
    const out = await r.json().catch(() => ({}));
    const res = Array.isArray(out) ? out[0] : out;
    const ok = res && res.statusCode >= 200 && res.statusCode < 300;
    console.log(ok ? `PASS: Resend accepted the email (id ${res.body && res.body.id}) to ${to}` : `FAIL: Resend answered ${res && res.statusCode}: ${JSON.stringify(res && res.body).slice(0, 300)}`);
    process.exitCode = ok ? 0 : 1;
  } finally {
    await api('POST', `/workflows/${id}/deactivate`);
    await api('DELETE', `/workflows/${id}`);
    console.log('test workflow deleted');
  }
})().catch((e) => { console.error('FAILED:', e.message); process.exit(1); });
