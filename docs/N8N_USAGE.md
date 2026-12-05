# n8n execution budget (9 Nov 2026)

n8n Cloud counts every workflow run. Keystone's plan looks like **Starter: 2,500 a month**. From 1 to 9 November the Sheet Poller alone (every 5 minutes) made about 2,530 runs, which is when n8n stopped running workflows. Set the real limit in Keystone Settings > `n8n_monthly_executions` and the day it resets in `n8n_reset_day`.

## Scheduled runs per month (30 days)

| Workflow | Before | After | New schedule |
|---|---:|---:|---|
| [Stock] Invoice Automation - Sheet Poller | 8,640 | 840 | every 30 min, 07:00-20:30 ("poll now" link still instant) |
| KS Switch-On | 2,880 | 120 | 07:07, 11:07, 15:07, 19:07 |
| KS AI Budget | 1,440 | 60 | 09:40, 17:40 |
| KS Agent - Sales Prep | 1,440 | 90 | 08:05, 13:05, 18:05 |
| KS Agent - Ops Monitor | 720 | 60 | 08:17, 18:17 (now also checks n8n usage) |
| KS Ops Manager | 60 | 60 | 07:30, 18:00 (unchanged) |
| KS Agent - Chief of Staff | 34 | 34 | 07:05 daily + Sunday 18:10 (unchanged) |
| Client Hunter, Outreach, Nurture | 90 | 90 | once a day each (unchanged) |
| KS Website Calculator clean-up | 30 | 4 | Sunday 03:10 (was daily) |
| Weekly Money, Monthly Reporting | 5 | 5 | unchanged |
| **Total scheduled** | **15,339** | **1,363** | **-91%** |

Also counted, depending on how n8n bills them:
- **Client Config sub-workflow** (called by the Sheet Poller once per invoicing client): before 8,640, after 840 per client. Several sources say n8n does not bill sub-workflow runs; the November numbers suggest that is true for this account.
- **Event runs** (website calculator, email opens/clicks, phone calls, invoices, quotes, audits, approvals): about 200-600 a month at launch, rising with clients. One phone call is about 4-6 runs.

**Estimate after:** about 1,560-1,960 a month (63-78% of 2,500) at launch.

Switched-off agents add little when they switch on: about 35 a month at 5 clients, and 9 more at 20 clients.

## Usage alert
Ops Monitor reads n8n's newest execution number twice a day. n8n numbers every run in order, so nothing is missed, and test or sub-workflow runs make the count read slightly high. It emails Bilal once at 80% and once at 100% of the plan, with a forecast for the month. Current figures: Keystone Settings > `n8n_exec_used`.

## Update 5 Dec 2026: everything running (cold outreach, replies, alerts, quote tool, audit flow)
Run `node ops/scripts/exec-budget.js --clients N` for any number of clients. Scheduled runs are exact (from the cron); event runs are estimates with the assumptions shown.

| Clients | Executions a month | Plan |
|---|---:|---|
| 0 | about 1,190 | Starter (2,500) is fine: 47% |
| 1 | about 3,150 | over Starter: upgrade to **Pro (10,000)** the day the first client signs |
| 3 | about 5,370 | Pro |
| 5 | about 7,600 | Pro (about 8 clients is the ceiling) |

The Sheet Poller (about 850 runs a month) stays off until a real client has invoicing on (`scripts/green-light.js` checks this). With one invoicing client it also starts about 850 Client Config sub-runs, which n8n may not bill; without them, one client is about 2,300.

Output with 0 clients:
```
SCHEDULED (exact, per average month)
   183   KS Audit Flow · 5 9,11,13,15,17,19 * * *
   122   KS Switch-On · 7 7,11,15,19 * * *
    91   KS Agent - Sales Prep · 5 8,13,18 * * *
    61   KS AI Budget · 40 9,17 * * *
    61   KS Agent - Ops Monitor · 17 8,18 * * *
    43   KS Cold Outreach · 40 9,13 * * 1-5
    30   KS Ops Manager · 30 7 * * *
    30   KS Ops Manager · 0 18 * * *
    30   KS Agent - Chief of Staff · 5 7 * * *
    30   KS Agent - Client Hunter · 35 20 * * *
    30   KS Agent - Outreach · 20 8 * * *
    30   KS Agent - Nurture · 20 10 * * *
     4   KS Weekly Money + Dashboard · 15 7 * * 1
     4   KS Website Calculator · 10 3 * * 0
     4   KS Agent - Chief of Staff · 10 18 * * 0
     1   [Stock] Monthly Reporting · 0 8 1 * *
   754   TOTAL scheduled

EVENTS (estimates, 0 clients)
    52   Cold email replies + bounces + complaints (Resend webhook) · 868 cold emails a month x ~6% (3-4% replies, 2% bounces)
    13   YES on a cold-reply draft · about a quarter of replies are interested
    78   Website quote tool (code request + code check + unsubscribe) · 30 verified visitors a month x ~2.6 calls
    72   Nurture email opens + clicks (tracking pixel/link) · each website lead gets ~4 emails in month 1; ~60% open or click
    56   Audit flow (Stripe webhooks, time picking, intake form, approvals) · 4 audits a month x ~14 events each
    10   Error alerts · one per failure; capped at one per workflow per 15 minutes
    60   Ops Notify (sub-workflow: alerts/approvals to Bilal) · about 2 a day
    30   Approvals (YES/NO links, Ops Manager) · about 1 a day
    60   Jarvis dashboard feed · about 2 views a day
     0   Phone calls (IVR + Vapi tools + post-call + Client Config) · 0 clients x 40 calls x ~5 runs
     0   Invoices (Invoice Automation + Client Config) and quotes · 0 clients x 30 jobs x 2 runs
     0   Sheet Poller Client Config sub-runs · one per invoicing client per poll (0 clients); may not be billed by n8n
   431   TOTAL events
  1185   TOTAL per month (Starter = 2,500; Pro = 10,000)
```
