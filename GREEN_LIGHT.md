# GREEN LIGHT: switching Keystone back on

**Keystone is PAUSED** (since 11 Nov 2026). Nothing runs until Bilal says **"GREEN LIGHT"**. Do not start this procedure before that.

Order: **alerts → core services → operations → agents → outside n8n**. Each stage is tested before the next. If a stage fails, stop and tell Bilal; do not go on. The whole procedure takes about 20 minutes and uses about 12 n8n executions for testing.

All commands run from `keystone-fix/ops`.

## 🚀 LAUNCH 17 DEC 2026: without the £100 audit booking (Bilal's decision, 16 Dec)
- **Held back:** **KS Audit Flow** stays **OFF** and the website booking page stays paused (`BOOK_PAUSED = true`). `scripts/green-light.js` skips it and doesn't count it as missing. S1, S2, S3 and A1 move to later.
- **Until then audits are booked by email:** the paused booking page and the nurture "Book my audit" button both point people to bilal.khan@ (forwards to keystoneconsultancy.co@gmail.com). Don't send `audit_payment_link` or `audit_free_link` to anyone yet.
- **Must be done before GREEN LIGHT (Claude in Chrome + Bilal, 16 Dec):**

| # | Item | Then say | Why it blocks launch |
|---|---|---|---|
| 1 | ✅ **R3 done 16 Dec**: new key 'Keystone n8n (Dec 2026)' (account khan.bilalbk408, Full access) is in n8n "Header Auth account 2"; email test **PASS**; my own checks moved to the same key. Delete the old keys `keystone n8n` (8 Nov, exposed) and `claude code` (9 Nov, my old check key), plus the wrong-account key in the other Resend account. | **"key in n8n"** ✓ | every Keystone email goes through Resend |
| 2 | **C1** Companies House key → n8n "Keystone Companies House". **16 Dec: credential exists and KS Cold Outreach is linked to it (redeployed, OFF), but the test FAILED**: Companies House says *"Invalid Authorization header"*, so the saved key isn't one it accepts. **Re-tested after "CH key fixed" (User field corrected): still the same 400 "Invalid Authorization header"** (2 more executions). **19:45 re-test: still 400. Header check (shape only, inside n8n): Basic auth, User = a valid 36-char key (UUID, no spaces) ✅, but the Password is NOT empty (43 characters, probably browser autofill) ❌. That is the cause.** Fix: open the credential, clear the Password field completely, save. Earlier fix notes: on developer.company-information.service.gov.uk → Your applications → Keystone outreach, check the app is **Live** and the key type is **REST**, check the key is not a "Streaming" or "JavaScript" key, copy it again with the copy button (no spaces or line breaks), and paste it as the credential's **User** (password empty). The simulated check on 3 real prospects passes (0800 HomeFix, Unbloc Drainage, Bucks Osteopathy → Cold email OK). | **"CH key fixed"** | cold outreach only emails companies it has checked |
| 3 | ✅ **C2 done 16 Dec**: `business_address` = "Keystone, 52 Pearl Gardens, Slough SL1 2YT". Simulated footer checked (0 executions): `The Keystone Team · Keystone Consultancy – Bilal Khan, trading as Keystone · 52 Pearl Gardens, Slough SL1 2YT`, plus the unsubscribe link and List-Unsubscribe header; sent from The Keystone Team &lt;team@…&gt;, replies to team@reply.… | **"address in"** ✓ | no cold email sends while it's empty |

- **Done already:** R1 DNS, both Resend domains verified, R2 forwarding (4/4 tested 7 Dec, confirmed in the gmail 16 Dec), L2 footer, alerts and notices to keystoneconsultancy.co@gmail.com (16 Dec).
- **Not launch blockers:**
  - **T1** (TPS screening): before your first cold *call*.
  - **L1** (solicitor): before your first Won.
  - **N1** (n8n Pro): the day the first client signs.
  - **P1** (Twilio): waits for your UTR.
- **n8n executions:** about 8 used in December (all test runs on 5 Dec), so about 2,492 of 2,500 are left. n8n has cleared its execution history, so check the exact number at n8n → Settings → Usage. The GREEN LIGHT procedure uses about 10.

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
| The Keystone Team &lt;team@keystoneconsultancyuk.co.uk&gt; | cold emails, the website quote code, audit booking emails |

  Reply-To: emails to clients and prospects → bilal.khan@keystoneconsultancyuk.co.uk (cold emails → team@reply.keystoneconsultancyuk.co.uk, so replies are logged). Only emails to Bilal himself have the gmail as Reply-To; clients never see it. Editable in Keystone Settings (`sender_personal`, `sender_accounts`, `sender_operations`, `sender_team`, `client_contact_email`). A client with their own From address keeps it.
- **Domain:** must be **verified** in Resend first (Launch inputs R1).

## Step 0c: audit flow: HELD BACK at the 17 Dec launch
KS Audit Flow stays off and `BOOK_PAUSED` stays `true`. Do this step only when Bilal wants online audit booking. Then:
1. Complete **S1** (Stripe test mode), **S3** (live key and webhook), and optionally **A1**.
2. Put `'KS Audit Flow'` back into `STAGES.ops` and `NEW_SINCE_PAUSE` in `scripts/green-light.js`, and remove it from `HELD_BACK`.
3. Set `BOOK_PAUSED = false` on the website.

**L1** is needed before the first Won either way.

## Step 0d: cold outreach (built 16 Nov, `ops/lib/coldoutreach.js`)
Needs Launch inputs **R1, R3, C1 and C2**. Receiving replies and the Resend webhook were done on 5 Dec.

**How it runs:**
   - You approve the first 20 cold emails one by one (Outreach agent YES/NO, all from The Keystone Team, with footer).
   - Then KS Cold Outreach sends automatically on weekdays at 09:40 and 13:40: 10 a day in week 1, 20 in week 2, 30 in week 3, and 40 from week 4.
   - Only prospects that Companies House shows as an active limited company or LLP are emailed.
   - Interested replies come to you as a YES/NO with a drafted answer. Every Monday you get a summary.
   - To stop at any time: `cold_outreach` = off.

## ☀️ MORNING SUMMARY (8 Dec), now superseded by the launch box above
Overnight: email DNS done and verified; ImprovMX forwarding live; 4 test emails delivered; website footer fixed and live. 0 n8n executions used on 7 Dec.

| # | What you do | Time | Then say |
|---|---|---|---|
| 1 | ✅ (16 Dec) **Check forwarding:** in keystoneconsultancy.co@gmail.com, find 4 emails titled `[KS TEST] Forwarding test: …@` (bilal.khan, accounts, operations, team). Check Spam too. Delete them after. | 2 min | **"forwarding OK"** (or tell me which are missing) |
| 2 | **R3: new Resend key:** steps in R3 below (create a Full-access key, put it in n8n credential "Header Auth account 2"; don't delete the old one yet). | 5 min | **"key in n8n"** |
| 3 | **C1: Companies House key:** steps in C1 below (free; Basic Auth credential "Keystone Companies House", key as the user, empty password). | 10 min | **"CH key added"** |
| 4 | **C2: business address:** type it on one line into Keystone Settings → `business_address` (virtual office options in C2). | 5–15 min | **"address in"** |
| 5 | **S1: Stripe test key**: moved to after launch (audit booking held back). | 10 min | **"Stripe test key in"** |

After "key in n8n" I'll open a secure form for the same key; paste it only there, never in chat. Then I'll remind you to delete the old key.

## Launch inputs (December 2026): Bilal's to-dos
Grouped by site, in the quickest order. Do **R1 first**: DNS can take hours to spread, so everything else gets done while it does. Each item: why, where, numbered steps. When an item asks you to paste a key into n8n, that is part of the item.

| # | Item | Site | Time | Can do now? |
|---|---|---|---|---|
| 1 | R1 DNS records | Namecheap | 15 min (+ up to 72 h to verify) | ✅ **Done 7 Dec**: both domains verified in Resend |
| 2 | R2 Email forwarding | ImprovMX + Namecheap | 2 min | ✅ **Done**: 4/4 arrived (checked 16 Dec) |
| 3 | R3 Rotate the Resend key | Resend + n8n | 5 min | Yes |
| 4 | C1 Companies House key | Companies House + n8n | 10 min | Yes |
| 5 | C2 Business address | Airtable (+ virtual office) | 5–15 min | Yes |
| 6 | A1 Airtable automation | Airtable | 10 min | Yes (optional) |
| 7 | S1 Stripe test key | Stripe + n8n | 10 min | Yes |
| 8 | S2 Stripe account for live | Stripe | 20 min | Yes |
| 9 | T1 TPS/CTPS screening | TPS website | 10 min | Before your first cold call |
| 10 | L1 Solicitor checks the agreement | Solicitor | (their time) | Before the first Won |
| 10b | L2 Footer "Ltd" wording | Website | 1 min | ✅ **Done 7 Dec** |
| 11 | S3 Switch Stripe to live | Stripe + n8n | 5 min | At GREEN LIGHT |
| 12 | N1 n8n Pro | n8n | 3 min | The day the first client signs |
| 13 | P1 Twilio number | Twilio + n8n | 30 min + Twilio's review | **Blocked: needs your HMRC UTR** |

About **1 h 30 min** of your time for items 1–9.

### — Namecheap —

#### R1. DNS records for email (Namecheap, ~15 min)
> ✅ **Done 7 Dec 2026.** All records checked from public DNS; Resend shows `keystoneconsultancyuk.co.uk` and `reply.keystoneconsultancyuk.co.uk` as **verified**. KS Switch-On records this in Keystone Settings at GREEN LIGHT.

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

2. **Mail Settings** → choose **Custom MX** and add these rows. The two `@` rows send your mail to ImprovMX, which forwards it (R2):

| Host | Mail server | Priority |
|---|---|---|
| `@` | `mx1.improvmx.com` | 10 |
| `@` | `mx2.improvmx.com` | 20 |
| `send` | `feedback-smtp.eu-west-1.amazonses.com` | 10 |
| `reply` | `receive-euw1.forge.rmta.net` | 10 |

   (Until 7 Dec this table had five `eforward…registrar-servers.com` rows for Namecheap's own forwarding. They are replaced by the two ImprovMX rows; see R2 for why.)
3. Host Records: TXT `@` = `v=spf1 include:spf.improvmx.com ~all` (ImprovMX's forwarding needs it; it replaces the old `spf.efwd.registrar-servers.com` value). **No clash with Resend:** Resend's SPF is on the `send` subdomain (TXT `send` above), and a domain may only have one SPF record per name, which is the case here: one on `@` (ImprovMX) and one on `send` (Resend).
4. Save all changes, then tell me "DNS done". I check every record from outside, ask Resend to verify both domains, and watch until both say **verified** (usually under an hour, up to 72).

#### R2. Email forwarding for bilal.khan@, accounts@, operations@, team@ (ImprovMX, ~10 min)
> **Status 7 Dec 2026, night:** MX/SPF swap live (checked via Google and Cloudflare DNS); both Resend domains verified. **4 test emails sent** (subject `[KS TEST] Forwarding test: …@`), one each to bilal.khan@, accounts@, operations@ and team@, from operations@ via Resend (0 n8n executions). Resend shows all 4 **delivered** (accepted by ImprovMX). **✅ 16 Dec: all 4 confirmed in the keystoneconsultancy.co@gmail.com inbox. R2 done.**

**Why:** Clients reply to these addresses, and you must get those replies. Resend only sends; it doesn't store your mail.
**Route used: ImprovMX (free), https://improvmx.com.** Namecheap's own forwarding (Domain → Redirect Email) is **not used**: it only works when Mail Settings is "Email Forwarding", and R1 needs **Custom MX** for the `send` and `reply` rows, so Namecheap shows "Your domain is using other email service" and blocks it.

**Done:**
- ImprovMX account (login keystoneconsultancy.co@gmail.com), domain `keystoneconsultancyuk.co.uk` added.
- Aliases, all forwarding to **keystoneconsultancy.co@gmail.com**: `bilal.khan`, `accounts`, `operations`, `team`, plus the catch-all `*` (any other address @keystoneconsultancyuk.co.uk).
- Replies to cold emails go to `team@reply.keystoneconsultancyuk.co.uk`. That is the separate `reply` subdomain, received by Resend and logged in Airtable, so it doesn't pass through ImprovMX.

**Steps left:**
1. Namecheap → Advanced DNS → Mail Settings (Custom MX): delete the five `eforward1–5.registrar-servers.com` rows; add `@` → `mx1.improvmx.com` (10) and `@` → `mx2.improvmx.com` (20). Keep the `send` and `reply` rows.
2. Host Records: change TXT `@` to `v=spf1 include:spf.improvmx.com ~all`.
3. Tell me **"MX swapped"**. I check the records from outside, then send one test email to each of the four addresses; you confirm all four arrived in keystoneconsultancy.co@gmail.com. ImprovMX's dashboard should also show the domain as "Email forwarding active".

**Personal gmail still used as a destination (checked 7 Dec, nothing changed; your decision):**

| Where | Current value | What it's for | Suggested |
|---|---|---|---|
| Keystone Settings → `alert_email` | khan.bilalbk408@gmail.com | YES/NO approvals, Ops summaries and other notices to you | `keystoneconsultancy.co@gmail.com` (or `bilal.khan@…`, which now forwards there) |
| `ops/lib/log.js` → `OPS_EMAIL` | same | fallback for alerts while the domain is unverified (Resend's test sender only reaches the Resend account owner) | can switch now the domain is verified |
| `ops/lib/registry.js` → `TEST_INBOX` | same | where demo-client "customer" emails go | same reason as above |
| `ops/scripts/email-test.js` default recipient | same | my one-off key test | same |
| `ops/changes/03b, 06, 08` (old patches) | same | demo-client invoice / call / report emails in the [Stock] workflows | same |

Already correct: `reply_to` = keystoneconsultancy.co@gmail.com (only on emails to you), `error_alert_to` and `client_contact_email` = bilal.khan@ (forwards to keystoneconsultancy.co@gmail.com). ✅ **Switched 16 Dec:** `alert_email`, `OPS_EMAIL`, `TEST_INBOX`, the email-test default and the patch files now use keystoneconsultancy.co@gmail.com.
- The old address remains only as `RESEND_OWNER`, the alerts fallback for when the domain isn't verified, because Resend's test sender can't reach anyone else.
- The [Stock] workflows already in n8n still send their *demo-client* emails to the old address until patches 03b/06/08 are re-applied. That's harmless: it's demo mail only.

### — Resend —

#### R3. Rotate the Resend API key: it was exposed (Resend, ~5 min)
**Why:** The current key was exposed. The new one must be **Full access**, because n8n reads cold-email replies with it.
**Where:** https://resend.com/api-keys
1. **Create API Key** → name `Keystone n8n (Dec 2026)` → Permission **Full access** → Domain **All domains** → Add. Copy the key (`re_…`); you only see it once.
2. n8n → https://keystoneconsultancy.app.n8n.cloud/home/credentials → open **Header Auth account 2** → Value = `Bearer ` + the new key → **Save**.
3. Tell me "key in n8n". I run `scripts/email-test.js` (1 execution). Pass: `PASS: Resend accepted the email`.
4. When I confirm the pass: back at https://resend.com/api-keys → the **old** key → **…** → Delete.
5. I'll then open a secure form for the same new key, so my own setup checks keep working. You paste it there, never in chat.

### — Companies House —

#### C1. Companies House API key (free, ~10 min)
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

### — Airtable —

#### C2. Business address for cold emails (~5 min, or ~15 min with a virtual office)
**Why:** UK marketing emails must show who sent them and a postal address. Every cold email footer shows `business_address`, and nothing sends while it's empty.
**Where:** Airtable → Keystone Client Finder → **Keystone Settings** → row `business_address`: https://airtable.com/app8WDGaKEamwXTqh/tblpgFrCOqt5H5yFn
1. Type the full postal address on one line, e.g. `Keystone, 12 Example Road, Slough SL1 1AA`.
2. To avoid showing your home address, buy a virtual business address first and use that. Checked 5 Dec 2026; prices are the providers' own, usually excluding VAT; check what's included before paying:
   - **The Hoxton Mix** (London EC2A): about £21/month billed yearly, £24.99/month billed monthly; mail scanning included. https://www.hoxtonmix.com/
   - **BetaOffice** (London EC2A): £23.99/month or £236/year, with digital mail handling (fair use). https://betaoffice.uk/
   - **No.1 Business Centre** (budget): about £80/year for a basic business address. https://no1businesscentre.co.uk/
   - As a sole trader you need a **trading/correspondence address**. A "registered office" add-on is only needed for a limited company, so don't pay for it now.
3. Tell me "address in". I check the cold email footer shows it (simulated, no executions).

#### A1. Airtable automation so ticks act straight away (Airtable, ~10 min, optional)
**Why:** Without it, things you tick in Audit Intakes (Confirm, Approve report, Outcome…) are picked up by the 2-hourly check (09:05–19:05). With it, they act within seconds.
**Where:** Airtable → Keystone Client Finder → **Automations** → Create.
1. **Trigger:** "When a record is updated", table **Audit Intakes**. Fields: Available slots, Confirm, Confirmed time at, Call 1 notes, Approve report, Call 2 slots, Confirm call 2, Call 2 confirmed at, Outcome.
2. **Action:** "Run a script". Input variable `recordId` = the trigger's Airtable record ID. Script:
   ```js
   const cfg = input.config();
   const settings = await base.getTable('Keystone Settings').selectRecordsAsync({ fields: ['Setting', 'Value'] });
   const row = settings.records.find((r) => r.getCellValueAsString('Setting') === 'audit_hook_token');
   await fetch('https://keystoneconsultancy.app.n8n.cloud/webhook/ks-audit-step', { method: 'POST', headers: { 'Content-Type': 'application/json' },
     body: JSON.stringify({ recordId: cfg.recordId, token: row ? row.getCellValueAsString('Value') : '' }) });
   ```
3. Turn it on. If your Airtable plan has no "Run a script" action, skip this item.

### — Stripe —

#### S1. Stripe TEST-mode key, to test the audit booking (Stripe + n8n, ~10 min)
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

#### S2. Stripe account ready for live payments (Stripe, ~20 min, your details only)
**Why:** Live charges need a fully activated Stripe account. One already exists: the live key worked on 15 Nov. You only need to finish anything Stripe still asks for.
**Where:** https://dashboard.stripe.com/ (Test mode **off**) → the banner or **Settings → Business** shows anything outstanding.
1. Complete any outstanding identity, business and **bank account for payouts** details. These are yours only; I never enter them.
2. Settings → **Payments → Payment methods**: card is on (Apple Pay / Google Pay come with it).
3. Settings → **Public details**: statement descriptor `KEYSTONE AUDIT` or similar, support email `bilal.khan@keystoneconsultancyuk.co.uk`. Not the gmail: clients see this.

#### S3. Switch the audit booking to LIVE (at GREEN LIGHT, ~5 min)
1. Live dashboard → Developers → API keys → **Create restricted key**, same permissions as S1. Copy the `rk_live_…` key.
2. n8n → credentials → **Keystone Stripe** → Value = `Bearer rk_live_…` → Save (replaces the test key).
3. Stripe live → Developers → Webhooks → "Keystone audit flow (KS Audit Flow)" (`we_1Uc7iYJR8vcxCxOmQ9hh9x4B`) → **Enable**. Or I do it.
4. Website: in `keystone-website-v3/book-audit.js` set `BOOK_PAUSED = false` (I do this in Step 5 of GREEN LIGHT).
5. Links to send:
   - £100 audit: Keystone Settings → `audit_payment_link` (the booking page);
   - free audit for High-value leads: `audit_free_link`. Don't post it publicly.
6. Already done on 5 Dec: the November "hold" Stripe link I made was **deactivated**, so it can't bypass the new flow. Your own older link `buy.stripe.com/eVqdRa…` charges £100 straight away and skips all of this. Archive it in Stripe → Payment links if nothing else uses it.

### — n8n —

#### N1. Upgrade n8n to Pro the day your first client signs (~3 min)
**Why:** With everything running and no clients, Keystone uses about **1,190 executions a month** (47% of Starter's 2,500). One client takes it to about **3,150** (over Starter), five clients to about **7,600**. Pro (10,000) covers roughly 8 clients. Breakdown: `docs/N8N_USAGE.md`, or run `node scripts/exec-budget.js --clients N`.
**Where:** n8n → https://keystoneconsultancy.app.n8n.cloud → Settings → **Usage and plan** → Upgrade.
1. When the first client signs: upgrade to **Pro**. The payment is yours.
2. Then set Keystone Settings `n8n_monthly_executions` = `10000`, so the 80% usage alert uses the new limit.

### — Twilio —

#### P1. Twilio phone number (BLOCKED until your HMRC UTR arrives; then ~30 min + Twilio's review)
**Why:** The AI phone booking, SMS alerts and YES/NO-by-text all need a UK number. Twilio requires a verified business (regulatory bundle) before it sells a UK number, and as a sole trader that needs your UTR. Everything else is ready: see `docs/TWILIO_SETUP.md`.
**Where:** https://console.twilio.com → Phone Numbers → **Regulatory Compliance** → Bundles, then Phone Numbers → **Buy a number**.
1. **Regulatory bundle:** Create a bundle → country **United Kingdom**, number type **Local**, end-user type **Business** (sole trader). Enter your business details, address and UTR, and upload the proof Twilio asks for. These are yours only; I never enter them. Submit, then wait for approval (Twilio says usually 1–3 business days).
2. **Buy the number:** once approved, Buy a number → United Kingdom → Local, Voice + SMS → pick one (a Slough 01753 number suits). Assign the approved bundle. About £1–£4/month; your decision.
3. **Rotate the Auth Token** (the old one was exposed in November): Console home → Account Info → Auth Token → **Rotate / create secondary**, promote it, then n8n → credentials → **Twilio** → paste the Account SID and the new token → Save.
4. **Keystone Settings:** `twilio_account_sid` = `AC…`, `alert_sms_to` = your mobile (`+447…`), `twilio_from` = the new number (`+441…`). Fill `twilio_from` last.
5. Tell me "number in". I connect it (either KS Switch-On at its next run, or `node ops/scripts/twilio-configure.js --enable-sms` straight away with no n8n executions; for that one you put the SID, token and number SID in `.env`, from `.env.example`), switch on SMS alerts, re-run the Vapi setup, and we do the 4-call test in `docs/TWILIO_SETUP.md` together (about 25 executions).

### — Other —

#### T1. Before any cold call: screen numbers against TPS / CTPS (~10 min to set up)
**Why:** UK law (PECR) bans marketing calls to numbers on the **Corporate TPS** (companies) or the **TPS** (individuals and sole traders) unless they've agreed to hear from you. Breaches are fined by the ICO. The cold-call script in `docs/audit-call-scripts.md` assumes you screen first. Cold *emails* don't need this: they rely on the Companies House check (C1).
**Where:** https://www.tpsonline.org.uk (official registers, and the screening services they license) · ICO guidance: https://ico.org.uk → search "telephone marketing".
1. Choose a TPS/CTPS screening option on the TPS site that suits a small number of calls. I couldn't find current prices; check before paying.
2. Before each call session, screen the numbers. Note "TPS checked [date]" in Prospects → Your notes.
3. If a number is registered: don't call. Email instead (limited companies only; cold outreach does that).
4. Keep a do-not-call note on anyone who says "don't call again" (Prospects → Do not email + Your notes).

#### L1. Client agreement checked by a solicitor (before the first Won)
**Why:** Setting Outcome = Won sends `docs/CLIENT_AGREEMENT.md` as the agreement. It is a draft until a solicitor has read it.
1. Send `docs/CLIENT_AGREEMENT.md` to a solicitor; apply their changes (or ask me to).
2. Keystone Settings: `agreement_approved` = `yes`, and fill `keystone_xero_tenant_id` (so the setup invoice comes from Keystone's own Xero).

#### L2. Sole-trader wording (was "KEYSTONE FINANCE OPS LTD")
> ✅ **Done 7 Dec 2026.** Your wording **"Keystone Consultancy – Bilal Khan, trading as Keystone"** is now used:
> - **website footer:** index, services, privacy, book-audit and audit-booked pages;
> - **cold email footer:** `lib/coldoutreach.js`; can be overridden with Keystone Settings `trading_name`;
> - **nurture email footer:** `lib/nurture.js`;
> - the old website copies in this repo.
>
> Already correct: the privacy page ("run by Bilal Latif Khan, a sole trader") and the client agreement ("Bilal Latif Khan, trading as Keystone, a sole trader"). Sender names (Keystone Accounts / Operations / Team, Bilal Khan | Keystone) have no "Ltd". "Ltd" now appears only in client and demo company names.
> Checked live on 7 Dec: all 5 pages show the new footer; it fits a phone screen; the calculator and booking page are still paused.
> **Still to check in Stripe:** the account's public business name and statement descriptor (S2). It must not say Ltd.

### Already done (5 Dec, no input needed)
- Receiving domain `reply.keystoneconsultancyuk.co.uk` created in Resend (receiving only). It becomes active with R1's last TXT row and the `reply` MX row.
- Resend webhook `d5e3b9eb-276e-4f5c-a227-1116da12670b` → `https://keystoneconsultancy.app.n8n.cloud/webhook/ks-resend-events` for `email.received`, `email.bounced`, `email.complained`.
  - **Test once the domain is verified and KS Cold Outreach is on:** reply to a test cold email and check Airtable → Prospects shows the reply.
- Replies to interested leads go out from **Bilal Khan | Keystone &lt;bilal.khan@keystoneconsultancyuk.co.uk&gt;** (checked in code and by test).

## Step 1: alerts
```bash
NODE_USE_ENV_PROXY=1 KS_GREEN_LIGHT=1 node --no-warnings scripts/green-light.js alerts
```
Switches on **KS Ops - Notify**, **Keystone – Error Alerts** and **KS Switch-On**, then runs the Switch-On check once. That check marks the email domain (already verified in Resend) as `Verified` in Keystone Settings, so from here on every alert and notice goes from the Keystone domain to keystoneconsultancy.co@gmail.com.
- **Pass:** all three say `ON` and `active`, the check says `OK`, and `domain_status = Verified`.
- **If `domain_status` isn't Verified:** stop. Before then, Resend's test sender only reaches the old Resend account inbox.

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
- **Switches on:** Ops Manager, AI Budget, Website Calculator, Nurture Tracking, Jarvis Feed and Agent Switch. (Switch-On is already on, from Step 1. **KS Audit Flow stays off.**)
- **Tests (each should say OK):**
  - Jarvis feed should return `ok:true`;
  - the email open pixel should return 200;
  - the website calculator bot test should return 200, and it stores and sends nothing.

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
   - **Leave `BOOK_PAUSED = true`** in `book-audit.js` (audit booking held back; see Step 0c).
   - Once R2 forwarding is proven, merge branch `green-light-contact` (replaces the gmail with bilal.khan@ on every page).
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
- **Pass:** `Missing: none` and `Held back on purpose: KS Audit Flow (off)`. The script then sets `system_status` = `LIVE` by itself.
- **Report to Bilal:** a short list of what's back on, each test result, and the n8n executions used by the tests.

## If you need to pause again
- Run `scripts/green-light.js status` to see what is on.
- Set `system_status` = `PAUSED`, then switch off every active workflow in n8n (as on 11 Nov 2026).
- Repeat the "What was paused" list above.
