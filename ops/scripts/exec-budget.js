'use strict';
// Monthly n8n execution estimate with everything running (docs/N8N_USAGE.md). Read-only: no n8n calls.
//   node scripts/exec-budget.js [--clients N]
// Scheduled runs are counted exactly from each workflow's cron over an average month (30.44 days, 21.7 weekdays).
// Event runs (webhooks) use the assumptions listed below; change them to match reality.
// The Sheet Poller is only switched on once a real client has invoicing (green-light.js), so it counts from 1 client.
const { build } = require('./build-workflows');
const n8nStock = { '[Stock] Invoice Automation - Sheet Poller': '*/30 7-20 * * *', '[Stock] Monthly Reporting': '0 8 1 * *' };
const ON_AT_GREEN_LIGHT = ['Keystone – Error Alerts', 'KS Ops - Notify', 'KS Quote Calculator', 'KS Audit Agent', 'KS Weekly Money + Dashboard', 'KS Ops Manager', 'KS AI Budget', 'KS Switch-On',
  'KS Website Calculator', 'KS Nurture Tracking', 'KS Jarvis Feed', 'KS Agent Switch', 'KS Audit Flow', 'KS Agent - Ops Monitor', 'KS Agent - Chief of Staff', 'KS Agent - Client Hunter',
  'KS Agent - Outreach', 'KS Agent - Sales Prep', 'KS Agent - Nurture', 'KS Cold Outreach'];

// fires per average month for a 5-field cron (minute hour dom month dow) as used in Keystone.
function field(f, min, max) {
  if (f === '*') return max - min + 1;
  return f.split(',').reduce((n, part) => {
    const [range, step] = part.split('/');
    let [a, b] = range === '*' ? [min, max] : range.split('-').map(Number);
    if (b === undefined) b = step ? max : a;
    return n + Math.floor((b - a) / (Number(step) || 1)) + 1;
  }, 0);
}
function perMonth(cron) {
  const [mi, h, dom, mon, dow] = cron.replace(/^CRON_TZ=\S+\s+/, '').trim().split(/\s+/);
  const perDay = field(mi, 0, 59) * field(h, 0, 23);
  if (dom !== '*') return perDay * field(dom, 1, 31) * (mon === '*' ? 1 : field(mon, 1, 12) / 12);
  if (dow !== '*') return perDay * field(dow.replace(/7/g, '0'), 0, 6) * 30.44 / 7;
  return perDay * 30.44;
}

function scheduled({ clients = 0 } = {}) {
  const { workflows } = build({ write: false });
  const rows = [];
  for (const name of ON_AT_GREEN_LIGHT) {
    const wf = workflows[name];
    if (!wf) continue;
    for (const nd of wf.nodes.filter((x) => x.type === 'n8n-nodes-base.scheduleTrigger')) {
      const cron = nd.parameters.rule.interval[0].expression;
      rows.push({ workflow: name, trigger: nd.name, cron, perMonth: Math.round(perMonth(cron)) });
    }
  }
  for (const [name, cron] of Object.entries(n8nStock)) if (clients > 0 || !/Sheet Poller/.test(name)) rows.push({ workflow: name, trigger: 'schedule', cron, perMonth: Math.round(perMonth(cron)) });
  return rows;
}

// Event-driven runs per month. Each line: [what, runs per month, how it was worked out].
function events({ clients = 0, coldPerDay = 40, websiteLeads = 30, audits = 4 } = {}) {
  const coldSent = coldPerDay * 21.7;
  return [
    ['Cold email replies + bounces + complaints (Resend webhook)', Math.round(coldSent * 0.06), `${Math.round(coldSent)} cold emails a month x ~6% (3-4% replies, 2% bounces)`],
    ['YES on a cold-reply draft', Math.round(coldSent * 0.015), 'about a quarter of replies are interested'],
    ['Website quote tool (code request + code check + unsubscribe)', Math.round(websiteLeads * 2.6), `${websiteLeads} verified visitors a month x ~2.6 calls`],
    ['Nurture email opens + clicks (tracking pixel/link)', Math.round(websiteLeads * 4 * 0.6), 'each website lead gets ~4 emails in month 1; ~60% open or click'],
    ['Audit flow (Stripe webhooks, time picking, intake form, approvals)', audits * 14, `${audits} audits a month x ~14 events each`],
    ['Error alerts', 10, 'one per failure; capped at one per workflow per 15 minutes'],
    ['Ops Notify (sub-workflow: alerts/approvals to Bilal)', 60, 'about 2 a day'],
    ['Approvals (YES/NO links, Ops Manager)', 30, 'about 1 a day'],
    ['Jarvis dashboard feed', 60, 'about 2 views a day'],
    ['Phone calls (IVR + Vapi tools + post-call + Client Config)', clients * 40 * 5, `${clients} clients x 40 calls x ~5 runs`],
    ['Invoices (Invoice Automation + Client Config) and quotes', clients * 30 * 2, `${clients} clients x 30 jobs x 2 runs`],
    ['Sheet Poller Client Config sub-runs', Math.round(perMonth('*/30 7-20 * * *') * clients), `one per invoicing client per poll (${clients} clients); may not be billed by n8n`],
  ];
}

function report(opts) {
  const s = scheduled(opts);
  const ev = events(opts);
  const sTotal = s.reduce((a, r) => a + r.perMonth, 0);
  const eTotal = ev.reduce((a, r) => a + r[1], 0);
  return { scheduled: s, sTotal, events: ev, eTotal, total: sTotal + eTotal };
}

if (require.main === module) {
  const i = process.argv.indexOf('--clients');
  const clients = i > 0 ? Number(process.argv[i + 1]) : 0;
  const r = report({ clients });
  console.log('SCHEDULED (exact, per average month)');
  for (const x of r.scheduled.sort((a, b) => b.perMonth - a.perMonth)) console.log(String(x.perMonth).padStart(6), ' ', x.workflow, '·', x.cron);
  console.log(String(r.sTotal).padStart(6), '  TOTAL scheduled\n\nEVENTS (estimates, ' + clients + ' clients)');
  for (const [w, nn, why] of r.events) console.log(String(nn).padStart(6), ' ', w, '·', why);
  console.log(String(r.eTotal).padStart(6), '  TOTAL events\n' + String(r.total).padStart(6), '  TOTAL per month (Starter = 2,500; Pro = 10,000)');
}
module.exports = { perMonth, scheduled, events, report };
