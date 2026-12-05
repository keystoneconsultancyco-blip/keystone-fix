# Twilio number: 5-minute setup and test call

Everything is prepared; this only needs the number (GREEN_LIGHT.md P1, blocked until your HMRC UTR arrives).

## The values

| What | Value |
|---|---|
| Voice webhook ("A call comes in") | `https://keystoneconsultancy.app.n8n.cloud/webhook/twilio/inbound-call`, **HTTP POST** |
| Messaging webhook ("A message comes in") | `https://keystoneconsultancy.app.n8n.cloud/webhook/ks-ops-sms`, **HTTP POST** (your YES/NO replies by text) |
| Keystone Settings → `twilio_from` | the number, e.g. `+441753123456` |
| Keystone Settings → `twilio_account_sid` | `AC…` from the Twilio console home page |
| Keystone Settings → `alert_sms_to` | your mobile, `+447…` |
| Keystone Settings → `sms_alerts` | `on` (switches on texts for error alerts and the audit booking/approval notices) |
| n8n credential **Twilio** | Account SID + **new** Auth Token (rotate it: the old one was exposed in November) |
| Airtable → My Clients → demo row | `Business phone number` = the Twilio number; `Reception forwarding number` = your mobile |

## Setting it up (pick one)
- **Automatic:** fill `twilio_from` and `twilio_account_sid` in Keystone Settings. KS Switch-On sets both webhooks at its next run (07:07, 11:07, 15:07 or 19:07) and emails you "connected".
- **Script, straight away (no n8n executions):**
  1. copy `.env.example` to `.env` and fill it in;
  2. dry-run with `node ops/scripts/twilio-configure.js --dry-run`;
  3. then run `node ops/scripts/twilio-configure.js --enable-sms`.

  Pass: `PASS: +44… -> voice …/twilio/inbound-call | sms …/ks-ops-sms`, and `SMS on`.
- Then ask me to re-run the Vapi setup (`ops/scripts/vapi-setup.js`), so transfers go to the right number.

## Test-call checklist (about 10 minutes; full list in `docs/PHONE_LIVE_TEST.md`)
Call from a second phone, not your reception mobile.

| # | Do | Pass when |
|---|---|---|
| 1 | Call, press **1** | "Connecting you now", and your reception mobile rings |
| 2 | Call, press **2**: "I'd like a boiler service next Tuesday" | The AI offers times, books one and reads it back. Then **Google Calendar** has the event, and **both emails** arrive: the customer confirmation (to your test inbox for the demo client) and the business notification |
| 3 | **SIP failure:** in My Clients, set the demo `Vapi SIP URI` to `sip:nobody@sip.vapi.ai`, call and press 2 | "Having trouble connecting you… putting you through", reception rings, and the failed-handoff email arrives. **Put the SIP URI back afterwards** |
| 4 | Text `YES 0000` to the number from your mobile | You get "No pending approval with code 0000." back, which proves the SMS webhook works |

Execution cost: about 5–6 per call (IVR + Vapi tools + post-call + Client Config). The whole test is about 25.
Afterwards tell me, and I'll delete the test calendar events and rows.
