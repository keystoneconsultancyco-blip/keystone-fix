# Launch readiness report (5 Dec 2026)

Branch `launch-readiness`. Keystone is still **PAUSED**: `system_status` = PAUSED and **0 workflows active** (checked 5 Dec after the last task).
Everything you need to do is in **GREEN_LIGHT.md → Launch inputs**, in the quickest order.

## Summary

| # | Task | Status | How it was tested | n8n executions |
|---|---|---|---|---|
| 1 | Error alerts | **Done** | Real forced failure in n8n: the alert arrived with the workflow, failed node, error, UK time and execution link; a second failure within 15 minutes was suppressed. Plus simulator tests. | 4 |
| 2 | Resend (domain, receiving, key, webhook, reply sender) | **Done on my side; blocked on you** (R1 DNS, R2 forwarding, R3 key rotation) | Receiving domain and webhook created in Resend. `scripts/email-test.js` sent a real email through the n8n Resend credential. Reply sender checked by test. | 1 |
| 3 | Cold outreach inputs | **Done on my side; blocked on you** (C1 Companies House key, C2 address) | `scripts/ch-test.js` ready; it refuses to run without the key (0 executions). Execution budget counted from the real schedules. | 0 |
| 4 | Quote tool email gate | **Done** | Live test on a phone-sized screen: a real code email from The Keystone Team, a wrong code then the right one, the quote saved on the lead, and the lead excluded from cold outreach. Test data deleted. | 3 |
| 5 | Audit payment and booking | **Built; test blocked on you** (S1 Stripe test key) | 16 simulator tests (card saved, YES charges £100 once, 3-D Secure page, free link, day-6 card removal) and a mobile test of the booking page. `scripts/stripe-test.js` is ready for the test key. | 0 |
| 6 | Call scripts | **Done** | `docs/audit-call-scripts.md` checked against the five audit pillars in `lib/audit.js` and the prices in `docs/PRICING.md`. | 0 |
| 7 | Twilio number and phone test prep | **Built; blocked on your UTR** (P1) | `scripts/twilio-configure.js --dry-run` ran; without `.env` it stops safely. Simulator tests: Switch-On points the number at the phone menu and SMS, and turns SMS alerts on. | 0 |
| 8 | This report and GREEN_LIGHT.md reorder | **Done** | All workflows confirmed off. 153 tests pass. | 0 |
| | **Total** | | | **8** |

## Update 16 Dec: launch 17 Dec without the £100 audit booking
- KS Audit Flow stays off and the booking page stays paused; audits are booked by email to bilal.khan@ for now. S1–S3 later.
- Before GREEN LIGHT: **R3** ("key in n8n"), **C1** ("CH key added"), **C2** ("address in").
- Done since 7 Dec: R2 forwarding confirmed (4/4); alerts and notices now go to keystoneconsultancy.co@gmail.com; GREEN LIGHT turns Switch-On on first, so emails come from the verified domain from the start.
- n8n: about 8 executions used in December, so about 2,492 of 2,500 left (the history has been cleared, so check n8n → Settings → Usage for the exact figure).

## What's live-ready once you say GREEN LIGHT
- Error alerts (email; texts once Twilio exists).
- Quote tool email gate on the website.
- Everything that was running before the pause (GREEN_LIGHT.md Steps 1–6).

## What waits on you
- **Email from your own domain** (R1, R2, R3). Until R1 is verified, every email goes from Resend's test sender, which only reaches you.
- **Cold outreach:** C1 and C2, plus R1. Before any cold *calls*: T1 (TPS/CTPS screening).
- **Audit booking:**
  - **S1:** one test run in Stripe test mode, about 8 executions.
  - **S2 and S3** to go live.
  - **L1:** a solicitor checks the agreement before your first Won.
- **Phone booking and SMS:** P1, blocked until your **HMRC UTR** arrives.
- **Footer wording:** ✅ done 7 Dec. The website and email footers now say "Keystone Consultancy – Bilal Khan, trading as Keystone".

## Things to know
- **n8n plan:** with no clients, Keystone uses about 1,190 executions a month (Starter allows 2,500). One client takes it to about 3,150, so upgrade to Pro the day the first client signs (N1).
- **Old Stripe link:** your link `buy.stripe.com/eVqdRa…` charges £100 straight away and skips the new booking flow. Archive it unless something else uses it (S3, step 6).
- **SMS alerts:** they stay off (`sms_alerts` = off) until the Twilio number is connected and your mobile is in `alert_sms_to`; then they switch on by themselves.
- **Workflow exports:** every workflow I created or changed is exported as JSON in `n8n/workflows/`.
- **Website publishing hiccup (found 7 Dec):** GitHub's "Deploy to GitHub Pages" step failed on the 5 Dec and 7 Dec pushes (GitHub couldn't find its own upload), so the booking page and new footer weren't live. A re-run fixed it; all pages checked live on 7 Dec. If the site ever doesn't update: GitHub → keystone-website-v3 → Actions → the failed run → **Re-run jobs**.
