# Audit call scripts

Three conversations, in order:
- **(a)** The cold call, which books the audit.
- **(b)** Discovery call 1, which gets the numbers.
- **(c)** The follow-up 3–7 days later, which covers the services, the cost and why Keystone.

They use the same words as the cold emails and the website. **The offer is always "a fixed-scope Finance Ops Audit": two calls and a written report.** Never give a price before call (c).

Related:
- `docs/AUDIT_PLAYBOOK.md` covers the booking flow, Airtable fields and objection table.
- `ops/lib/audit.js` holds the five-pillar diagnosis and its £/hour formulas.
- `docs/PRICING.md` holds the only prices you may quote.

Plain English, no pressure. If they say no, thank them and stop.

---

## (a) Cold call: book the audit (3–5 minutes)

**Before you dial:**
- **Screen the number.** UK law (PECR) says you may not cold-call a number registered with the **Corporate TPS** (companies) or the **TPS** (sole traders), unless they've told you you may call. Screen it first (see GREEN_LIGHT.md T1). If it's registered, email instead (only to limited companies; cold outreach handles that).
- **Know your one fact.** Have one specific, true thing about them, from Client Hunter's notes in Airtable → Prospects → "Weak points found". For example: "your website says call for a quote, but there's no way to book online".
- **Pick the offer.** Check **Audit offer** on the prospect: £100 or Free. You don't say the price on this call either way.

### 1. Opening (15 seconds)
> "Hi, is that [name]? It's Bilal from Keystone. I'll be quick. Have you got two minutes, or is there a better time?"

- **Bad time:** "No problem. When's better?" Book the callback and hang up.

### 2. Why you're calling (30 seconds)
> "We help service businesses like yours stop losing time and money in the admin around the work: invoicing, chasing payments, missed calls and quotes. I was looking at [business] and noticed [one specific fact]. That's usually a sign that [jobs or cash] are slipping through."

### 3. One question (1–2 minutes). Let them talk.
> "How do you handle that at the moment?"

Follow up on whatever they say:
- "Roughly how many hours a week does that take?"
- "How often does it go wrong?"

### 4. The ask: a fixed-scope audit (30 seconds)
> "What we do first is a fixed-scope Finance Ops Audit. It's two short video calls and a written report. We look at five areas: invoicing and getting paid, cash flow, your numbers and reporting, bookings and admin, and planning. You get the hours and the money it's costing you, and exactly what we'd fix. No obligation to go any further. Would that be useful?"

### 5. Close (30 seconds)
- **Yes:**
  > "Great. I'll email you a link to book it now, and you choose the times."

  Send the booking link straight after the call. Use Keystone Settings → `audit_payment_link`, or `audit_free_link` if their Audit offer is Free.
- **"How much is it?"**
  > "It's a fixed fee and it's on the booking page. If you go ahead with us afterwards, it comes off the setup cost. I'll email you the link so you can see everything before you decide."

  Don't say the figure on the call.
- **"Send me some information":**
  > "Of course. I'll email you the booking page now. It explains exactly what's covered."
- **No:**
  > "No problem at all. Thanks for your time."

  Mark the prospect **Not pursuing**, and add **Do not email** if they say so.

### Gatekeeper
> "Hi, it's Bilal from Keystone. I'm trying to reach whoever looks after invoicing and the admin side. Is that [owner's name]?"

If they ask what it's about:
> "It's about how jobs get invoiced and paid. It's a short call."

### Voicemail (20 seconds)
> "Hi [name], it's Bilal from Keystone. I noticed [one fact] about [business] and had an idea that might save you some time on the admin side. I'll drop you an email with the details. Thanks."

Then make sure the prospect gets the email: the cold outreach flow, if they're a limited company, or a personal email from you.

---

## (b) Discovery call 1 (60 minutes): the five pillars

**Goal:** understand how money and time leak out of the business, in their words, with their numbers. You're not selling on this call.

**Take notes as you go.** After the call, type them into Audit Intakes → **Call 1 notes**. The report is written from your notes plus their intake form, and Opus never guesses a number you didn't write down. So for every answer, get a number: hours, £, days, a count, or a percentage.

### Open (3 minutes)
> "Thanks for making the time, [name]. I'll be taking notes so I can get the numbers right in your report. Here's how today works. I'll go through five areas: how you get paid, cash, your numbers, bookings and admin, and planning. For each one I want to know what happens now, how long it takes, and what goes wrong. Then I put numbers on it, and in a few days I come back with a written report and exactly what I'd fix."

Confirm what they put on the intake form (tools, team size, revenue band, top 3 manual tasks, admin hours a week):
> "Is that still right?"

### Pillar 1: Invoicing and collections (12 minutes)

| Ask | Note down |
|---|---|
| "Talk me through what happens from finishing a job to the money being in the bank." | the steps and who does each one |
| "How many invoices do you send a month? What's a typical invoice worth?" | invoices/month, average £ |
| "How long after the job does the invoice go out?" | days |
| "What are your payment terms, and how long do people actually take to pay?" | terms (days) vs actual (days) |
| "How much is overdue right now? What's the oldest?" | £ overdue, oldest (days) |
| "Who chases late payers, how, and how many hours a week does it take?" | hours/week |
| "When did an invoice last go out wrong: wrong amount, wrong customer, or missed altogether?" | what it cost |

### Pillar 2: Cash flow visibility (8 minutes)

| Ask | Note down |
|---|---|
| "How do you know what's in the bank and what's coming in over the next few weeks?" | daily / weekly / monthly / rarely |
| "How many times in the last year was cash tighter than you expected?" | count |
| "What did that cost you? A late supplier payment, an overdraft, a job you turned down?" | £ or what happened |

### Pillar 3: Reporting and KPIs (8 minutes)

| Ask | Note down |
|---|---|
| "Do you get a profit and loss each month, and how long after month-end?" | yes/no, days |
| "Which numbers do you look at every week?" | list (or "none") |
| "How many hours a month go on pulling numbers together, and who does it?" | hours/month |
| "When did a number surprise you, good or bad, too late to act on it?" | the story |

### Pillar 4: Bookings and admin (12 minutes)

| Ask | Note down |
|---|---|
| "Roughly how many calls come in a week? How many get missed or go to voicemail, especially evenings and weekends?" | calls/week, % missed |
| "Of the enquiry calls you do answer, how many become jobs? What's a typical job worth?" | conversion %, £/job |
| "How are bookings made, confirmed and moved? How many hours a week does that take?" | hours/week |
| "When did a missed call last turn into a job you know you lost?" | the story |
| "If you add everything up, how many hours a week go on admin across the team?" | hours/week (check against the form) |

### Pillar 5: Planning and growth (8 minutes)

| Ask | Note down |
|---|---|
| "How does someone get a quote from you, and how long until they have it?" | days |
| "How many quotes a week, and how many do you win? Do you follow up quotes that go quiet?" | quotes/week, win %, yes/no |
| "Do you have a budget or plan for this year? What would you do with the hours if you got them back?" | yes/no, **their exact words** |

### Putting a cost on it (during the call, 5 minutes)
> "What does an hour of your time, or your admin person's time, cost you?"

If they don't know, the report uses the UK median of £19.67 an hour (ONS, 2025). Read back the two or three biggest items and check them:
> "So invoices go out about 6 days after the job, and people pay in 45 days against 30-day terms. Does that sound right?"

Credibility beats a big number.

### Close (4 minutes)
> "That's really helpful. I'll put numbers on all of this, and you'll have a written report before our second call. That's where I show you what I found and exactly what I'd recommend, with prices. You'll get an email with times for that call in the next couple of days. It'll be 3 to 7 days from today."

- No prices on call 1. If they ask:
  > "Our prices are fixed and published. I'll show you exactly which parts apply to you on the next call."
- **Straight after:** type your notes into **Call 1 notes**. The report is written automatically, and you're alerted when it's ready.

---

## (c) Follow-up call (45 minutes, 3–7 days after call 1): services, cost, why Keystone

**Goal:** agree the problem, the cost of doing nothing and the fix, using their numbers from call 1. Then ask for the business. They've had the report for 24 hours.

### 1. Open (2 minutes)
> "Did you get a chance to read the report? What stood out?"

Let them talk first. Their reaction tells you which problem to lead with.

### 2. What we found (10 minutes)
Walk through the report's findings, one at a time, in their words:
> "You told me invoices go out about [x] days after the job. With [y] invoices a month at about £[z], that's £[amount] of your money sitting with customers at any time, and [hours] hours a year chasing it."

After each one:
> "Does that sound right?"

If they correct you, adjust the figure.

### 3. The cost of doing nothing (3 minutes)
> "Added up, that's about [hours] hours and £[total] a year, roughly £[total ÷ 12] a month. That's what it costs to change nothing, and it grows as you grow."

### 4. What you need (8 minutes)
Only recommend the services the report recommends, each tied to the finding it fixes:

| Service | Fixes |
|---|---|
| **Invoice Automation** | invoices drafted in Xero when the job is done, plus polite payment chasing (pillars 1 and 2) |
| **AI Phone Booking** | answers every call, books jobs into the calendar, flags urgent calls (pillar 4) |
| **Quote Calculator** | quotes the same day, by phone, form or by hand (pillar 5) |
| **Reporting Dashboard** | live figures and a weekly money email (pillars 2 and 3) |

> "You stay in control. Invoices are drafts until you approve them, and nothing goes to your customers except by rules you set."

### 5. The cost: exact prices from `docs/PRICING.md` (5 minutes)
Read them from the report. They are computed from the price list; never improvise.

| Item | Price |
|---|---|
| Setup, per service | Invoice Automation £1,750 · AI Phone Booking £1,250 · Quote Calculator £1,250 · Reporting Dashboard £1,500 |
| Multi-service discount on setup | 2 services 10% · 3 services 15% · 4 services 20% |
| Audit credit | the £100 audit fee comes off setup if they go ahead within 30 days (see "Audit credit" in Audit Intakes) |
| Monthly package | Starter £750 (1 service) · Growth £1,500 (up to 3) · Complete £2,500 (all 4, plus a custom AI agent) |
| Revenue band (monthly only) | £500k–£1M ×0.8 · £1M–£3M ×1.0 · £3M–£10M ×1.5 |
| Terms | 3-month minimum, then monthly rolling. Call minutes above 500 a month are passed on at cost. No VAT is charged. |

> "So that's [services]. Setup is £[setup after discount], less the £100 you've already paid: £[setup after credit] one-off. Then the [package] at £[monthly] a month. Against the £[monthly loss] a month it's costing you now, that pays back [x] times."

**Sense check:** the monthly fee should be no more than about a third of the monthly loss; the report warns you if it isn't. If it isn't, recommend fewer services. Never discount outside the price list.

### 6. Why Keystone (5 minutes)
- **Against doing nothing:**
  > "Doing nothing costs £[total] a year, and it doesn't go away."
- **Against hiring an admin person:**
  > "A full-time admin person is roughly £25–30k a year plus employer costs, holidays and sickness, and they still miss the 7pm call. This runs every day, logs everything, and costs £[monthly] a month."
- **Against doing it yourself with software:**
  > "You can buy the tools. The work is joining them to your Xero, your phone and your jobs sheet, and keeping them working. That's what the monthly fee covers: we monitor it and fix it."

### 7. Close (5 minutes)
> "Based on what you've told me, I'd start with [services]. Shall we go ahead?"

- **Yes:**
  > "Great. You'll get our agreement from me and the setup invoice from Keystone Accounts today."

  Set **Outcome** = Won.
- **"I need to think":**
  > "Of course. What do you want to think through: the price, the timing, or whether it'll work?"

  Answer that one thing.
  > "The £100 credit holds until [date in Audit credit]."
- **No:** thank them. Set **Outcome** = Lost. If they ticked consent on the intake form, they get the monthly tips emails; otherwise nothing.

Objection answers are in `docs/AUDIT_PLAYBOOK.md`.
