'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { build } = require('../scripts/build-workflows');
const { simulate } = require('../scripts/simulate');
const wf = build({ write: false }).workflows['Keystone – Error Alerts'];
const payload = { execution: { id: '901', url: 'https://keystoneconsultancy.app.n8n.cloud/workflow/abc/executions/901', error: { message: 'Request failed with status code 401' }, lastNodeExecuted: 'Send cold email' }, workflow: { id: 'abc', name: 'KS Cold Outreach' } };
const sRecs = (x) => Object.entries(x).map(([k, v]) => ({ fields: { Setting: k, Value: v } }));
function run(S, staticData = {}) {
  const writes = [];
  const m = {
    'Get failed execution': () => ({ statusCode: 200, body: { data: {} } }), 'Get settings': () => ({ statusCode: 200, body: { records: sRecs(S) } }),
    'Get client': () => ({ statusCode: 200, body: { records: [] } }), 'Email sender settings': () => ({ statusCode: 200, body: { records: sRecs(S) } }),
    'Airtable write': (req) => { writes.push(req); return { body: {} }; }, 'Send email': (req) => { writes.push(req); return { body: { id: 'e' } }; }, 'Send SMS': (req) => { writes.push({ sms: req }); return {}; },
  };
  return simulate(wf, { start: 'On workflow failure', items: [payload], mocks: m, staticData }).then((r) => ({ r, writes, emails: writes.filter((w) => w.url === 'https://api.resend.com/emails').map((w) => w.body), sms: writes.filter((w) => w.sms) }));
}
test('alert content: workflow, failed node, error, UK time, execution link', async () => {
  const x = await run({ domain_status: 'Verified', sending_domain: 'keystoneconsultancyuk.co.uk' });
  assert.deepEqual(x.r.errors, []);
  const e = x.emails[0];
  assert.deepEqual(e.to, ['bilal.khan@keystoneconsultancyuk.co.uk']);
  assert.equal(e.from, 'Keystone Operations <operations@keystoneconsultancyuk.co.uk>');
  for (const re of [/Workflow: KS Cold Outreach/, /Failed node: Send cold email/, /Error message: Request failed with status code 401/, /Time: .+\(UK time\)/, /Execution: https:\/\/keystoneconsultancy\.app\.n8n\.cloud\/workflow\/abc\/executions\/901/]) assert.match(e.text, re);
  assert.equal(x.sms.length, 0, 'SMS stays off until sms_alerts = on');
});
test('before the domain is verified: goes to the Resend account inbox and says so', async () => {
  const x = await run({});
  assert.deepEqual(x.emails[0].to, ['khan.bilalbk408@gmail.com']); assert.match(x.emails[0].text, /not verified in Resend yet/);
});
test('SMS branch only with sms_alerts = on; one alert per workflow per 15 minutes', async () => {
  const S = { sms_alerts: 'on', twilio_from: '+441234567890', alert_sms_to: '+447700900000' };
  const st = {};
  const a = await run(S, st);
  assert.equal(a.sms.length, 1); assert.equal(a.emails.length, 1);
  const b = await run(S, a.r.state.staticData);
  assert.equal(b.emails.length, 0); assert.equal(b.sms.length, 0);
  assert.ok(b.writes.some((w) => w.url && /suppressed/.test(JSON.stringify(w.body))), 'still logged');
});
