# GREEN LIGHT: switching Keystone back on

**Keystone is PAUSED** (since 11 Nov 2026). Nothing runs until Bilal says **"GREEN LIGHT"**. Do not start this procedure before that.

Order: **alerts → core services → operations → agents → outside n8n**. Each stage is tested before the next. If a stage fails, stop and tell Bilal; do not go on. The whole procedure takes about 20 minutes and uses about 12 n8n executions for testing.

All commands run from `keystone-fix/ops`.

## What was paused (for reference)
- **n8n:** all 26 active workflows switched off. Full backups and the list of which were on are in `n8n/backups/2026-11-11-pause/` (`_active_before_pause.json`). 12 workflows were already off (tests, helpers, and agents waiting for client thresholds); they stay off.
- **Claude scheduled task:** "Email Bilal the trading trial report" (one-off, was due 14 Nov 09:00) was switched off. All other Keystone scheduled tasks were already off.
- **Jarvis GitHub Actions:** the hourly "Jarvis agents" schedule was taken out of `.github/workflows/agents.yml` on `main` (it can still be run by hand).
- **Website:** the calculator shows "coming soon" (`CALC_PAUSED = true` in `script.js`) and the two "See a live example" demo links are commented out.
- **Keystone Settings:** `system_status` = `PAUSED`. While it says PAUSED, `scripts/deploy.js` and `scripts/stock.js` will not switch any workflow on.

## Step 0: before you start (2 minutes)
1. Bilal has said **"GREEN LIGHT"** (in his own words, in the conversation).
2. n8n has executions left this month: n8n → Settings → Usage. If the allowance is used up, nothing will run: upgrading or waiting for the reset is Bilal's decision.
3. Look at the current state (read only, no executions):
   ```bash
   NODE_USE_ENV_PROXY=1 node --no-warnings scripts/green-light.js status
   ```
   Expect: `system_status = PAUSED`, 0 active workflows.

## Step 0b: apply the email sender update (from 15 Nov; no executions)
```bash
NODE_USE_ENV_PROXY=1 KS_GREEN_LIGHT=1 node --no-warnings scripts/green-light.js senders
```
- **What it does:**
  - redeploys every KS workflow with the new senders, all kept **off**;
  - patches the [Stock] workflows (change 11: Reply-To on their 10 email nodes, and Client Config rebuilt);
  - backs up each [Stock] workflow first.
- **Pass:** every line says `(off)` and the last line says `Active workflows after the sender update: 0`.
- **Who emails come from** once Resend has verified `keystoneconsultancyuk.co.uk` (until then, Resend's test sender, which reaches only Bilal):

| Sender | Used for |
|---|---|
| Bilal Khan \| Keystone &lt;bilal.khan@keystoneconsultancyuk.co.uk&gt; | outreach, proposals, audits, nurture, client emails from Bilal |
| Keystone Accounts &lt;accounts@keystoneconsultancyuk.co.uk&gt; | invoices, quotes, payment reminders |
| Keystone Operations &lt;operations@keystoneconsultancyuk.co.uk&gt; | bookings, reports, alerts, all automatic notifications |

  Reply-To on every email: keystoneconsultancy.co@gmail.com. All four are editable in Keystone Settings (`sender_personal`, `sender_accounts`, `sender_operations`, `reply_to`). A client with their own From address keeps it.
- **Domain:** on 15 Nov Resend showed the domain as **failed**: none of the DNS records were found. Add the records from the DNS email in Namecheap first. Switch-On (Step 3) then asks Resend to check again.

## Step 0c: audit flow (built 15 Nov, see `docs/AUDIT_PLAYBOOK.md`)
Do these before Step 3, which switches on **KS Audit Flow**:
1. **n8n credential "Keystone Stripe":** n8n → Credentials → New → **Header Auth**. Name: `Keystone Stripe`; header name: `Authorization`; value: `Bearer rk_live_…`, the same restricted key you gave me. Then run Step 0b again so the Stripe steps are redeployed.
2. **Stripe webhook on:** Stripe → Developers → Webhooks → "Keystone audit flow (KS Audit Flow)" (`we_1Uc7iYJR8vcxCxOmQ9hh9x4B`) → **Enable**. Or ask me to enable it.
3. **Airtable automation:** Airtable → Keystone Client Finder → Automations → Create:
   - **Trigger:** "When a record is updated", table **Audit Intakes**. Fields: Available slots, Confirm, Confirmed time at, Call 1 notes, Approve report, Call 2 slots, Confirm call 2, Call 2 confirmed at, Outcome.
   - **Action:** "Run a script". Input variable `recordId` = the trigger's Airtable record ID. Script:
     ```js
     const cfg = input.config();
     const settings = await base.getTable('Keystone Settings').selectRecordsAsync({ fields: ['Setting', 'Value'] });
     const row = settings.records.find((r) => r.getCellValueAsString('Setting') === 'audit_hook_token');
     await fetch('https://keystoneconsultancy.app.n8n.cloud/webhook/ks-audit-step', { method: 'POST', headers: { 'Content-Type': 'application/json' },
       body: JSON.stringify({ recordId: cfg.recordId, token: row ? row.getCellValueAsString('Value') : '' }) });
     ```
   - Turn it on. If your Airtable plan has no "Run a script" action, skip this: the audit flow still checks every 2 hours from 09:05 to 19:05, so things you tick are actioned within 2 hours instead of straight away.
4. **Email forwarding:** Namecheap → Domain → **Redirect Email**: `bilal.khan@`, `accounts@` and `operations@` keystoneconsultancyuk.co.uk → your gmail. Client replies go to bilal.khan@, so test it by sending an email there.
5. **Website contact address:** once forwarding works, merge branch `green-light-contact` in `keystone-website-v3`. It replaces the gmail with bilal.khan@ on every page.
6. **Before the first Won:** a solicitor checks `docs/CLIENT_AGREEMENT.md`, then set `agreement_approved` = yes and fill `keystone_xero_tenant_id`.

## Step 0d: cold outreach (built 16 Nov, `ops/lib/coldoutreach.js`)
1. **Companies House API key** (free): register at developer.company-information.service.gov.uk, create an application, then add a "REST" API key. In n8n → Credentials → New → **Basic Auth**: name `Keystone Companies House`, user = the key, password empty. Then run Step 0b again.
2. **Business address:** Keystone Settings → `business_address`. Every cold email shows it; nothing sends while it is empty. A virtual office address is fine if you'd rather not show your home.
3. **Receiving replies:** Resend → Domains → add `reply.keystoneconsultancyuk.co.uk` with **receiving** switched on. Add the MX record Resend shows in Namecheap (host `reply`). Replies to cold emails go to team@reply.…
4. **Resend webhook:** Resend → Webhooks → add `https://keystoneconsultancy.app.n8n.cloud/webhook/ks-resend-events` with events `email.received`, `email.bounced`, `email.complained`. Or ask me to create it.
5. **n8n Resend key must be full access** (credential "Header Auth account 2"), so n8n can read the replies.
6. **How it runs:**
   - You approve the first 20 cold emails one by one (Outreach agent YES/NO, all from The Keystone Team, with footer).
   - Then KS Cold Outreach sends automatically on weekdays at 09:40 and 13:40: 10 a day in week 1, 20 in week 2, 30 in week 3, and 40 from week 4.
   - Only prospects that Companies House shows as an active limited company or LLP are emailed.
   - Interested replies come to you as a YES/NO with a drafted answer. Every Monday you get a summary.
   - To stop at any time: `cold_outreach` = off.

## Launch inputs (December 2026): Bilal's to-dos
Grouped and timed in Task 8. Each item: what, why, where, steps.

### R1. DNS records for email (Namecheap, ~15 min)
**Why:** Resend can't send from keystoneconsultancyuk.co.uk, and can't receive replies, until these exist. On 5 Dec the main domain showed **failed** (no records found).
**Where:** https://ap.www.namecheap.com/domains/list → **Manage** next to keystoneconsultancyuk.co.uk → **Advanced DNS**.
1. **Host Records** → Add New Record, then type the host exactly as shown (Namecheap adds the domain itself):

| Type | Host | Value | TTL |
|---|---|---|---|
| TXT | `resend._domainkey` | `p=MIGfMA0GCSqGSIb3DQEBAQUAA4GNADCBiQKBgQCwekGshQ9vFjOE/v7EzMHBaBMheh/VytKBxngQGuF5Iy6g4n178DOU9AiEUxsmeYjgteUrruUVtwzpa7FZ0SCPDUw2+JcKtetCkEG2YK/Uwn8G9WeKyjJ6P7SqS3GrYLFs6ky+MfCKxO1GDe+cTMG2kRefypciOB+M6SeuTHqFbwIDAQAB` | Automatic |
| TXT | `send` | `v=spf1 include:amazonses.com ~all` | Automatic |
| CNAME | `rsend` | `send.forge.rmta.net` | Automatic |
| TXT | `_dmarc` | `v=DMARC1; p=none;` | Automatic |
| TXT | `resend._domainkey.reply` | `p=MIGfMA0GCSqGSIb3DQEBAQUAA4GNADCBiQKBgQDEoAGSZ+5jMpxNGGdxiENqDWglMifPL1BtNbABGm/Rny7ihMdiKHm+rPkOtTXI2dr1R0S+WbiuuKOCQegoFZ1soTeo3ILCGN/A2+os3on4AEJGwE1J96gT+RzDoW73dW7fUdN7a76d238IeWWo0P2R17acHaUFkL8GJXKvwdUUnQIDAQAB` | Automatic |

2. **Mail Settings** → choose **Custom MX** and add these rows. The first five keep your forwarding (R2) working:

| Host | Mail server | Priority |
|---|---|---|
| `@` | `eforward1.registrar-servers.com` | 10 |
| `@` | `eforward2.registrar-servers.com` | 10 |
| `@` | `eforward3.registrar-servers.com` | 10 |
| `@` | `eforward4.registrar-servers.com` | 15 |
| `@` | `eforward5.registrar-servers.com` | 20 |
| `send` | `feedback-smtp.eu-west-1.amazonses.com` | 10 |
| `reply` | `receive-euw1.forge.rmta.net` | 10 |

3. Host Records: keep (or add) TXT `@` = `v=spf1 include:spf.efwd.registrar-servers.com ~all`. Namecheap's forwarding needs it.
4. Save all changes, then tell me "DNS done". I check every record from outside, ask Resend to verify both domains, and watch until both say **verified** (usually under an hour, up to 72).

### R2. Email forwarding for bilal.khan@, accounts@, operations@, team@ (Namecheap, ~5 min)
**Why:** Clients reply to these addresses, and you must get those replies. Resend only sends; it doesn't store your mail.
**Where:** Namecheap → Domain List → Manage → **Redirect Email**.
1. Add forwarders: `bilal.khan` → your gmail; `accounts` → your gmail; `operations` → your gmail; `team` → your gmail.
2. Save. In the input session I send a test to bilal.khan@ and we check it lands in your gmail.
3. If Namecheap says forwarding only works in "Email Forwarding" mode (it can conflict with R1's Custom MX), use the free **ImprovMX** instead (https://improvmx.com):
   - add the domain and the same four aliases;
   - in R1, replace the five `eforward` rows with `mx1.improvmx.com` (10) and `mx2.improvmx.com` (20);
   - replace the `@` SPF with `v=spf1 include:spf.improvmx.com ~all`.

### R3. Rotate the Resend API key: it was exposed (Resend, ~5 min)
**Why:** The current key was exposed. The new one must be **Full access**, because n8n reads cold-email replies with it.
**Where:** https://resend.com/api-keys
1. **Create API Key** → name `Keystone n8n (Dec 2026)` → Permission **Full access** → Domain **All domains** → Add. Copy the key (`re_…`); you only see it once.
2. n8n → https://keystoneconsultancy.app.n8n.cloud/home/credentials → open **Header Auth account 2** → Value = `Bearer ` + the new key → **Save**.
3. Tell me "key in n8n". I run `scripts/email-test.js` (1 execution). Pass: `PASS: Resend accepted the email`.
4. When I confirm the pass: back at https://resend.com/api-keys → the **old** key → **…** → Delete.
5. I'll then open a secure form for the same new key, so my own setup checks keep working. You paste it there, never in chat.

### C1. Companies House API key (free, ~10 min)
**Why:** Cold outreach only emails active limited companies and LLPs, which is what makes cold B2B email legal under PECR. The check needs this key. Without it, no prospect is ever marked "Cold email OK".
**Where:** https://developer.company-information.service.gov.uk/
1. **Sign in / Register**: create an account with your email (the same GOV.UK-style login as Companies House WebFiling is fine).
2. Go to **Your applications** → **Create an application**:
   - Name: `Keystone outreach`;
   - Description: `Checks prospects are limited companies before B2B email`;
   - Environment: **Live**.
3. Open the application → **Create new key** → key type **REST** → Create. Copy the key (a long string of letters and dashes).
4. n8n → https://keystoneconsultancy.app.n8n.cloud/home/credentials → **Add credential** → search **Basic Auth**:
   - Name: `Keystone Companies House` (exactly);
   - User: the key;
   - Password: leave **empty**.
   - **Save**.
5. Tell me "CH key added". I run `NODE_USE_ENV_PROXY=1 node --no-warnings scripts/ch-test.js` (1 execution, looks up Tesco PLC). Pass: `PASS: TESCO PLC (00445790), type plc, status active`. Then I redeploy KS Cold Outreach so its Companies House step is connected.

### C2. Business address for cold emails (~5 min, or ~15 min with a virtual office)
**Why:** UK marketing emails must show who sent them and a postal address. Every cold email footer shows `business_address`, and nothing sends while it's empty.
**Where:** Airtable → Keystone Client Finder → **Keystone Settings** → row `business_address`: https://airtable.com/app8WDGaKEamwXTqh/tblpgFrCOqt5H5yFn
1. Type the full postal address on one line, e.g. `Keystone, 12 Example Road, Slough SL1 1AA`.
2. To avoid showing your home address, buy a virtual business address first and use that. Checked 5 Dec 2026; prices are the providers' own, usually excluding VAT; check what's included before paying:
   - **The Hoxton Mix** (London EC2A): about £21/month billed yearly, £24.99/month billed monthly; mail scanning included. https://www.hoxtonmix.com/
   - **BetaOffice** (London EC2A): £23.99/month or £236/year, with digital mail handling (fair use). https://betaoffice.uk/
   - **No.1 Business Centre** (budget): about £80/year for a basic business address. https://no1businesscentre.co.uk/
   - As a sole trader you need a **trading/correspondence address**. A "registered office" add-on is only needed for a limited company, so don't pay for it now.
3. Tell me "address in". I check the cold email footer shows it (simulated, no executions).

### N1. Upgrade n8n to Pro the day your first client signs (~3 min)
**Why:** With everything running and no clients, Keystone uses about **1,190 executions a month** (47% of Starter's 2,500). One client takes it to about **3,150** (over Starter), five clients to about **7,600**. Pro (10,000) covers roughly 8 clients. Breakdown: `docs/N8N_USAGE.md`, or run `node scripts/exec-budget.js --clients N`.
**Where:** n8n → https://keystoneconsultancy.app.n8n.cloud → Settings → **Usage and plan** → Upgrade.
1. When the first client signs: upgrade to **Pro**. The payment is yours.
2. Then set Keystone Settings `n8n_monthly_executions` = `10000`, so the 80% usage alert uses the new limit.

### S1. Stripe TEST-mode key, to test the audit booking (Stripe + n8n, ~10 min)
**Why:** The new audit booking is built and tested in simulation (16 tests), but it must run once against Stripe test mode before going live:
- the card is saved without charging;
- your one-click YES charges £100 off-session;
- 3-D Secure cards get a payment page;
- day 6 removes the card.

No real money moves in test mode.
**Where:** https://dashboard.stripe.com/test/apikeys (make sure **Test mode** is switched on, top right).
1. **Create restricted key** → name `Keystone n8n TEST`, with:
   - **Write:** Customers, Checkout Sessions, PaymentIntents, SetupIntents, PaymentMethods, Webhook Endpoints;
   - **Read:** Events.
   Create, then copy the `rk_test_…` key.
2. I open a secure form for it (for my Stripe test script). Paste it there, never in chat.
3. n8n → https://keystoneconsultancy.app.n8n.cloud/home/credentials → **Add credential** → **Header Auth**:
   - Name: `Keystone Stripe` (exactly);
   - Header name: `Authorization`;
   - Value: `Bearer ` + the `rk_test_…` key.
   - Save.
4. Tell me "Stripe test key in". I then:
   - run `scripts/stripe-test.js`: real Stripe Checkout with test card 4242, an off-session £100, the no-double-charge check, and a 3-D Secure card (0 n8n executions);
   - redeploy KS Audit Flow so its 6 Stripe steps connect;
   - create a TEST-mode Stripe webhook to n8n;
   - book once through the website page with a test card, approve with the YES link, and check the charge, Google Meet and emails (about 8 executions);
   - delete the test data.

### S2. Stripe account ready for live payments (Stripe, ~20 min, your details only)
**Why:** Live charges need a fully activated Stripe account. One already exists: the live key worked on 15 Nov. You only need to finish anything Stripe still asks for.
**Where:** https://dashboard.stripe.com/ (Test mode **off**) → the banner or **Settings → Business** shows anything outstanding.
1. Complete any outstanding identity, business and **bank account for payouts** details. These are yours only; I never enter them.
2. Settings → **Payments → Payment methods**: card is on (Apple Pay / Google Pay come with it).
3. Settings → **Public details**: statement descriptor `KEYSTONE AUDIT` or similar, support email `bilal.khan@keystoneconsultancyuk.co.uk`. Not the gmail: clients see this.

### S3. Switch the audit booking to LIVE (at GREEN LIGHT, ~5 min)
1. Live dashboard → Developers → API keys → **Create restricted key**, same permissions as S1. Copy the `rk_live_…` key.
2. n8n → credentials → **Keystone Stripe** → Value = `Bearer rk_live_…` → Save (replaces the test key).
3. Stripe live → Developers → Webhooks → "Keystone audit flow (KS Audit Flow)" (`we_1Uc7iYJR8vcxCxOmQ9hh9x4B`) → **Enable**. Or I do it.
4. Website: in `keystone-website-v3/book-audit.js` set `BOOK_PAUSED = false` (I do this in Step 5 of GREEN LIGHT).
5. Links to send:
   - £100 audit: Keystone Settings → `audit_payment_link` (the booking page);
   - free audit for High-value leads: `audit_free_link`. Don't post it publicly.
6. Already done on 5 Dec: the November "hold" Stripe link I made was **deactivated**, so it can't bypass the new flow. Your own older link `buy.stripe.com/eVqdRa…` charges £100 straight away and skips all of this. Archive it in Stripe → Payment links if nothing else uses it.

### P1. Twilio phone number (BLOCKED until your HMRC UTR arrives; then ~30 min + Twilio's review)
**Why:** The AI phone booking, SMS alerts and YES/NO-by-text all need a UK number. Twilio requires a verified business (regulatory bundle) before it sells a UK number, and as a sole trader that needs your UTR. Everything else is ready: see `docs/TWILIO_SETUP.md`.
**Where:** https://console.twilio.com → Phone Numbers → **Regulatory Compliance** → Bundles, then Phone Numbers → **Buy a number**.
1. **Regulatory bundle:** Create a bundle → country **United Kingdom**, number type **Local**, end-user type **Business** (sole trader). Enter your business details, address and UTR, and upload the proof Twilio asks for. These are yours only; I never enter them. Submit, then wait for approval (Twilio says usually 1–3 business days).
2. **Buy the number:** once approved, Buy a number → United Kingdom → Local, Voice + SMS → pick one (a Slough 01753 number suits). Assign the approved bundle. About £1–£4/month; your decision.
3. **Rotate the Auth Token** (the old one was exposed in November): Console home → Account Info → Auth Token → **Rotate / create secondary**, promote it, then n8n → credentials → **Twilio** → paste the Account SID and the new token → Save.
4. **Keystone Settings:** `twilio_account_sid` = `AC…`, `alert_sms_to` = your mobile (`+447…`), `twilio_from` = the new number (`+441…`). Fill `twilio_from` last.
5. Tell me "number in". I connect it (either KS Switch-On at its next run, or `node ops/scripts/twilio-configure.js --enable-sms` straight away with no n8n executions; for that one you put the SID, token and number SID in `.env`, from `.env.example`), switch on SMS alerts, re-run the Vapi setup, and we do the 4-call test in `docs/TWILIO_SETUP.md` together (about 25 executions).

### T1. Before any cold call: screen numbers against TPS / CTPS (~10 min to set up)
**Why:** UK law (PECR) bans marketing calls to numbers on the **Corporate TPS** (companies) or the **TPS** (individuals and sole traders) unless they've agreed to hear from you. Breaches are fined by the ICO. The cold-call script in `docs/audit-call-scripts.md` assumes you screen first. Cold *emails* don't need this: they rely on the Companies House check (C1).
**Where:** https://www.tpsonline.org.uk (official registers, and the screening services they license) · ICO guidance: https://ico.org.uk → search "telephone marketing".
1. Choose a TPS/CTPS screening option on the TPS site that suits a small number of calls. I couldn't find current prices; check before paying.
2. Before each call session, screen the numbers. Note "TPS checked [date]" in Prospects → Your notes.
3. If a number is registered: don't call. Email instead (limited companies only; cold outreach does that).
4. Keep a do-not-call note on anyone who says "don't call again" (Prospects → Do not email + Your notes).

### Already done (5 Dec, no input needed)
- Receiving domain `reply.keystoneconsultancyuk.co.uk` created in Resend (receiving only). It becomes active with R1's last TXT row and the `reply` MX row.
- Resend webhook `d5e3b9eb-276e-4f5c-a227-1116da12670b` → `https://keystoneconsultancy.app.n8n.cloud/webhook/ks-resend-events` for `email.received`, `email.bounced`, `email.complained`.
  - **Test once the domain is verified and KS Cold Outreach is on:** reply to a test cold email and check Airtable → Prospects shows the reply.
- Replies to interested leads go out from **Bilal Khan | Keystone &lt;bilal.khan@keystoneconsultancyuk.co.uk&gt;** (checked in code and by test).

## Step 1: alerts
```bash
NODE_USE_ENV_PROXY=1 KS_GREEN_LIGHT=1 node --no-warnings scripts/green-light.js alerts
```
Switches on **KS Ops - Notify** and **KS Ops - Failure Alerts**. Pass: both say `ON` and `active`.

## Step 2: core services
```bash
NODE_USE_ENV_PROXY=1 KS_GREEN_LIGHT=1 node --no-warnings scripts/green-light.js core
```
- **Switches on:**
  - both Client Config sub-workflows;
  - Invoice Automation and the Sheet Poller;
  - Monthly Reporting;
  - Phone IVR, Vapi Tools and Post-Call;
  - Quote Calculator, Audit Agent, and Weekly Money + Dashboard.
- **Tests:** the demo quote form page should return 200; invoice "poll now" should return 2xx; the newest execution should show as `success`.
- **If something fails:** check n8n → Executions, and Bilal's inbox for a failure alert. A failure alert arriving also proves Step 1 works.

## Step 3: operations
```bash
NODE_USE_ENV_PROXY=1 KS_GREEN_LIGHT=1 node --no-warnings scripts/green-light.js ops
```
- **Switches on:** Ops Manager, AI Budget, Switch-On, Website Calculator, Nurture Tracking, Jarvis Feed, Agent Switch and **KS Audit Flow** (new; it was never on before the pause).
- **Tests (each should say OK):**
  - Jarvis feed should return `ok:true`;
  - the email open pixel should return 200;
  - the website calculator bot test should return 200, and it stores and sends nothing;
  - the Switch-On check should return 2xx. It also re-checks the email domain `keystoneconsultancyuk.co.uk` with Resend.

## Step 4: agents
```bash
NODE_USE_ENV_PROXY=1 KS_GREEN_LIGHT=1 node --no-warnings scripts/green-light.js agents
```
- **Switches on:** Ops Monitor, Chief of Staff, Client Hunter, Outreach, Sales Prep and Nurture. Onboarding, Client Success, CFO, Content, Compliance and Systems Builder stay off until their client thresholds.
- **Test:** Ops Monitor runs once. Pass: its row in Airtable → Agent Team Log says **26/26 workflows on**, and it records `n8n_exec_used`.
- **No forced runs:** the other agents start on their normal schedules, because forced runs would spend AI credit and could send emails.

## Step 5: outside n8n
1. **Website** (`keystone-website-v3`, branch `main`):
   - In `script.js`, set `var CALC_PAUSED = false;`.
   - In `index.html` and `services.html`, un-comment the two `<!-- PAUSED until GREEN LIGHT: ... -->` demo links.
   - Commit and push. GitHub Pages republishes in about a minute.
   - Then open the live site, click "Get your estimate", and check the form appears (not "coming soon").
2. **Jarvis** (`Jarvis` repo, branch `main`):
   - In `.github/workflows/agents.yml`, put the schedule back under `on:`:
     ```yaml
     on:
       schedule:
         - cron: "17 * * * *"
       workflow_dispatch:
     ```
   - Commit and push. Check GitHub → Actions → "Jarvis agents" shows the next scheduled run.
3. **Claude scheduled task** "Email Bilal the trading trial report":
   - **Before 14 Nov 09:00:** switch it back on.
   - **After that time:** ask Bilal whether to run it once now.
   - "Keystone Nurture reply check" stays off until Bilal adds the Gmail and Airtable connectors to it.

## Step 6: final check
```bash
NODE_USE_ENV_PROXY=1 KS_GREEN_LIGHT=1 node --no-warnings scripts/green-light.js check
```
- **Pass:** `Active now: 26. Active before the pause: 26. Missing: none`. The script then sets `system_status` = `LIVE` by itself.
- **Report to Bilal:** a short list of what's back on, each test result, and the n8n executions used by the tests.

## If you need to pause again
- Run `scripts/green-light.js status` to see what is on.
- Set `system_status` = `PAUSED`, then switch off every active workflow in n8n (as on 11 Nov 2026).
- Repeat the "What was paused" list above.
