'use strict';
// Points the Keystone Twilio number at n8n (the same webhooks KS Switch-On sets automatically), then optionally switches
// on the SMS branches (Keystone – Error Alerts and the audit booking / approval notices via KS Ops - Notify).
//   node scripts/twilio-configure.js --dry-run         show what would change (no Twilio call, no secrets needed)
//   node scripts/twilio-configure.js                   set the number's Voice + SMS webhooks (needs ../.env)
//   node scripts/twilio-configure.js --enable-sms      also set twilio_from, alert_sms_to, sms_alerts=on in Keystone Settings
// .env (repo root, never committed; see .env.example): TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_NUMBER_SID, ALERT_SMS_TO.
// No n8n executions. The auth token is only sent to api.twilio.com and never printed.
const fs = require('fs');
const path = require('path');
const BASE = 'https://keystoneconsultancy.app.n8n.cloud/webhook';
const WEBHOOKS = { VoiceUrl: `${BASE}/twilio/inbound-call`, VoiceMethod: 'POST', SmsUrl: `${BASE}/ks-ops-sms`, SmsMethod: 'POST' };

function loadEnv() {
  const f = path.join(__dirname, '../../.env');
  const env = {};
  if (fs.existsSync(f)) for (const line of fs.readFileSync(f, 'utf8').split(/\r?\n/)) { const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/); if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, ''); }
  return { ...env, ...Object.fromEntries(Object.entries(process.env).filter(([k]) => /^(TWILIO_|ALERT_SMS_TO)/.test(k))) };
}

(async () => {
  const dry = process.argv.includes('--dry-run');
  const sms = process.argv.includes('--enable-sms');
  console.log('Webhooks to set on the number:'); for (const [k, v] of Object.entries(WEBHOOKS)) console.log('  ' + k + ' = ' + v);
  if (dry) { console.log('Dry run: nothing changed.'); return; }
  const E = loadEnv();
  const miss = ['TWILIO_ACCOUNT_SID', 'TWILIO_AUTH_TOKEN', 'TWILIO_NUMBER_SID'].filter((k) => !E[k]);
  if (miss.length) throw new Error('Missing in .env: ' + miss.join(', ') + ' (copy .env.example to .env and fill it in).');
  if (!/^AC[0-9a-f]{32}$/.test(E.TWILIO_ACCOUNT_SID) || !/^PN[0-9a-f]{32}$/.test(E.TWILIO_NUMBER_SID)) throw new Error('TWILIO_ACCOUNT_SID must start AC and TWILIO_NUMBER_SID must start PN (32 hex characters after).');
  const auth = 'Basic ' + Buffer.from(E.TWILIO_ACCOUNT_SID + ':' + E.TWILIO_AUTH_TOKEN).toString('base64');
  const url = `https://api.twilio.com/2010-04-01/Accounts/${E.TWILIO_ACCOUNT_SID}/IncomingPhoneNumbers/${E.TWILIO_NUMBER_SID}.json`;
  const r = await fetch(url, { method: 'POST', headers: { Authorization: auth, 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(WEBHOOKS).toString() });
  const j = await r.json();
  if (!r.ok) throw new Error(`Twilio said ${r.status}: ${j.message || ''}`);
  const okSet = j.voice_url === WEBHOOKS.VoiceUrl && j.sms_url === WEBHOOKS.SmsUrl;
  console.log((okSet ? 'PASS' : 'CHECK') + `: ${j.phone_number} -> voice ${j.voice_url} | sms ${j.sms_url}`);
  if (sms) {
    if (!/^[+]44\d{9,10}$/.test(String(E.ALERT_SMS_TO || ''))) throw new Error('ALERT_SMS_TO must be your mobile in +44 format.');
    const { airtableToken } = require('./secrets');
    const AT = require('../config/airtable.json');
    const rows = [['twilio_from', j.phone_number], ['alert_sms_to', E.ALERT_SMS_TO], ['sms_alerts', 'on']];
    const u = await fetch(`https://api.airtable.com/v0/${AT.baseId}/${AT.tables.settings}`, { method: 'PATCH', headers: { Authorization: 'Bearer ' + airtableToken(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ performUpsert: { fieldsToMergeOn: ['Setting'] }, records: rows.map(([Setting, Value]) => ({ fields: { Setting, Value } })) }) });
    console.log(u.ok ? 'SMS on: twilio_from, alert_sms_to set; sms_alerts = on (error alerts + Ops Notify texts).' : 'Could not update Keystone Settings (' + u.status + ').');
  }
})().catch((e) => { console.error('FAILED:', e.message); process.exit(1); });
