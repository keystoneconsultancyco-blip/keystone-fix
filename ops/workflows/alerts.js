'use strict';
// Keystone – Error Alerts (was "KS Ops - Failure Alerts", same workflow id GKF6X82UvFFth43w). n8n Error Trigger, set as the
// "Error workflow" on EVERY Keystone workflow (deploy.js and stock.js do this). On any failure: workflow, failed node,
// error message, UK time and a link to the execution, plus the client and a plain-English cause.
//  - Email via Resend to error_alert_to (bilal.khan@keystoneconsultancyuk.co.uk). Until the domain is verified in Resend,
//    Resend can only deliver to the account owner, so it goes to that inbox instead (and says so).
//  - SMS via Twilio: off until Keystone Settings > sms_alerts = on (needs twilio_from + alert_sms_to).
//  - At most one alert per workflow per 15 minutes (repeats are counted in the next one). Agent Log row every time.
const n = require('../scripts/n8n');
const L = ['alerts', 'requests', 'log', 'registry'];

const settingsMap = `
const rows = ($('Get settings').first().json.body || {}).records || [];
const S = {}; for (const r of rows) S[r.fields.Setting] = (r.fields.Value || '').trim();`;

const nodes = [
  n.errorTrigger('On workflow failure'),
  n.code('Prepare execution lookup', `
const p = $input.first().json;
const id = p.execution && p.execution.id;
return [{ json: { payload: p, req: { url: 'https://keystoneconsultancy.app.n8n.cloud/api/v1/executions/' + (id || '0') + '?includeData=true' } } }];`),
  Object.assign(n.http('Get failed execution', 'n8n', { method: 'GET', sendBody: false }), { onError: 'continueRegularOutput' }),
  n.code('Prepare settings query', `
return [{ json: { req: KS.requests.airtableList(AIRTABLE.baseId, AIRTABLE.tables.settings, { maxRecords: 50 }) } }];`, { libs: L }),
  Object.assign(n.airtableHttp('Get settings', 'GET'), { onError: 'continueRegularOutput' }),
  n.code('Prepare client query', `
const ex = $('Get failed execution').first().json;
const found = KS.alerts.findClientId(ex && ex.body ? ex.body.data : null);
const formula = found.clientId ? '{Client ID} = ' + KS.log.formulaString(found.clientId) : 'FALSE()';
return [{ json: { clientId: found.clientId, req: KS.requests.airtableList(AIRTABLE.baseId, AIRTABLE.tables.clients, { formula, maxRecords: 1 }) } }];`, { libs: L }),
  Object.assign(n.airtableHttp('Get client', 'GET'), { onError: 'continueRegularOutput' }),
  n.code('Build alerts', `
const { alerts: Al, requests: R, log: Lg } = KS;
${settingsMap}
const payload = $('Prepare execution lookup').first().json.payload;
const clientId = $('Prepare client query').first().json.clientId;
const rec = (($json.body || {}).records || [])[0];
const clientName = rec ? rec.fields['Client name'] : '';
const a = Al.buildAlert(payload, { clientId, clientName });
const wfName = (payload.workflow && payload.workflow.name) || 'unknown';
const t = Al.throttle($getWorkflowStaticData('global'), wfName, new Date(), { smsEveryMins: 15, emailEveryMins: 15 });
const writes = [];
// bilal.khan@ once the domain is verified; before that Resend only delivers to its account owner (Lg.OPS_EMAIL).
const verified = S.domain_status === 'Verified' && !!S.sending_domain;
const wanted = (S.error_alert_to || 'bilal.khan@keystoneconsultancyuk.co.uk').split(',').map((x) => x.trim()).filter(Boolean);
const to = verified ? wanted : [Lg.RESEND_OWNER];
const note = verified ? '' : '\\n\\n(Sent to the Resend account inbox because keystoneconsultancyuk.co.uk is not verified in Resend yet; it will go to ' + wanted.join(', ') + ' once it is.)';
if (t.sendEmail) writes.push(R.write.email(R.email({ sender: 'operations', from: R.EMAIL_FROM, to, subject: a.subject + (t.repeats ? ' (+' + t.repeats + ' repeats in the last 15 min)' : ''), html: a.html + (note ? '<p style="font-size:12px;color:#666">' + Lg.escapeHtml(note.trim()) + '</p>' : ''), text: a.text + note })));
const smsOn = S.sms_alerts === 'on' && !!S.alert_sms_to && !!S.twilio_from;
if (t.sendSms && smsOn) writes.push(R.write.sms(S.twilio_from, S.alert_sms_to, a.sms));
writes.push(R.write.airtable(R.airtableCreate(AIRTABLE.baseId, AIRTABLE.tables.agentLog, [Lg.logRecord({ clientId: a.clientId || '', service: 'monitor', event: 'workflow_failed', outcome: 'Escalated', decision: 'Alert ' + (t.sendSms && smsOn ? 'SMS+email' : t.sendEmail ? 'email' : 'suppressed (repeat within 15 min)'), reasoning: a.plain + ' | ' + a.message, reference: a.workflow, workflow: 'Keystone – Error Alerts', executionId: a.executionId, details: { level: a.level, customerAffected: a.customerAffected, url: a.url } })])));
return [{ json: { alert: a, smsOn, emailTo: to, throttle: t, writes } }];`, { libs: L }),
];
const tail = n.writesTail();
nodes.push(...tail.nodes);
const edges = [
  ['On workflow failure', 'Prepare execution lookup'], ['Prepare execution lookup', 'Get failed execution'], ['Get failed execution', 'Prepare settings query'],
  ['Prepare settings query', 'Get settings'], ['Get settings', 'Prepare client query'], ['Prepare client query', 'Get client'], ['Get client', 'Build alerts'],
  ['Build alerts', 'Fan out writes'], ...tail.edges,
];
module.exports = n.workflow('Keystone – Error Alerts', nodes, edges, { errorWorkflow: false, tags: ['keystone', 'ops'] });
