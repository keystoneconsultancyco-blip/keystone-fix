'use strict';
// One real Companies House lookup through n8n's "Keystone Companies House" credential (1 n8n execution).
//   NODE_USE_ENV_PROXY=1 node --no-warnings scripts/ch-test.js [companyNumber]     (default 00445790 = Tesco PLC)
// Creates a temporary workflow, runs it once, switches it off and deletes it. Does nothing if the credential is missing.
const n = require('./n8n');
const { n8nKey } = require('./secrets');
const N8N = 'https://keystoneconsultancy.app.n8n.cloud';
const api = async (method, p, body) => { const r = await fetch(N8N + '/api/v1' + p, { method, headers: { 'X-N8N-API-KEY': n8nKey(), 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined }); return { status: r.status, body: await r.json().catch(() => ({})) }; };

(async () => {
  const number = (process.argv[2] || '00445790').toUpperCase();
  const creds = (await api('GET', '/credentials?limit=100')).body.data || [];
  const cred = creds.find((c) => c.name === 'Keystone Companies House');
  if (!cred) { console.log('NOT READY: add the n8n credential "Keystone Companies House" first (GREEN_LIGHT.md C1). No executions used.'); process.exitCode = 2; return; }
  const path = 'ks-test-ch-' + Math.random().toString(36).slice(2, 10);
  const wf = n.workflow('KS Test - Companies House check', [
    n.webhook('Run', path, { respond: 'lastNode' }),
    n.code('Request', `return [{ json: { req: { url: 'https://api.company-information.service.gov.uk/company/${number}' } } }];`),
    n.http('Lookup', 'companiesHouse', { method: 'GET', sendBody: false }),
  ], [['Run', 'Request'], ['Request', 'Lookup']], { errorWorkflow: false, tags: ['keystone', 'test'] });
  for (const nd of wf.nodes) for (const [type, c] of Object.entries(nd.credentials || {})) c.id = (creds.find((x) => x.type === type && x.name === c.name) || {}).id;
  const created = await api('POST', '/workflows', { name: wf.name, nodes: wf.nodes, connections: wf.connections, settings: { executionOrder: 'v1' } });
  if (!created.body.id) throw new Error('could not create the test workflow: ' + JSON.stringify(created.body).slice(0, 300));
  const id = created.body.id;
  try {
    await api('POST', `/workflows/${id}/activate`);
    await new Promise((r) => setTimeout(r, 1500));
    const out = await (await fetch(`${N8N}/webhook/${path}`, { method: 'POST' })).json().catch(() => ({}));
    const res = Array.isArray(out) ? out[0] : out;
    const b = (res && res.body) || {};
    if (res && res.statusCode === 200 && b.company_name) console.log(`PASS: ${b.company_name} (${b.company_number}), type ${b.type}, status ${b.company_status}`);
    else { console.log(`FAIL: Companies House answered ${res && res.statusCode}${res && res.statusCode === 401 ? ' (wrong key, or the key was pasted as the password instead of the username)' : ''}`); console.log('  Companies House said:', JSON.stringify(b).slice(0, 300)); process.exitCode = 1; }
  } finally { await api('POST', `/workflows/${id}/deactivate`); await api('DELETE', `/workflows/${id}`); }
})().catch((e) => { console.error('FAILED:', e.message); process.exit(1); });
