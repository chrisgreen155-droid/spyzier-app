# Money Leak Check (working name)

A website for business owners. Each owner logs in and sees only their own
business, crew, jobs, stock, and money. Website first, phone app later.
Manual numbers and uploads first; QuickBooks, Square, Shopify, Jobber, and
Housecall Pro connections come later, one at a time.

`brain.py` holds the working calculations. It is **not** the website yet:
logins, a database, payments, keeping owners' data apart, uploads, and outside
connections still have to be built around it.

Run the tests from the repository root:

    python3 -m unittest money_leak_check.test_brain -v

## The five money mistakes
1. Thinking sales are profit — `money_kept`, `money_by_period`
2. Earning money and not collecting it — `unpaid_money`, `failed_payments_and_credits`
3. Costs rise, prices stay still — `price_check`
4. Cash trapped in stock, quiet bills, bad deals — `inventory_check`, `quiet_bills`, `deal_check`, `supplier_true_cost`
5. Paid hours in the wrong place — `schedule_check`, `job_tracker`

Also: `owner_warnings`, `five_moves`, `tax_set_aside` (rough set-aside only,
not tax advice), `contract_check` (a first read, not legal advice).

## Job Tracker
Crew phone buttons: Start My Day, On my way, Arrived, Finding the problem,
Waiting on part, Working, Done. The owner sees expected range, actual time,
reason, labor, parts, invoice, callbacks, and whether the job made money.

Fairness rules: use the shop's own past jobs for a normal range, ask why
before blaming a worker, fast does not count if callbacks rise, no constant
GPS in version one.

## Contract Check
Owner uploads a screenshot, photo, PDF, or Word file. The site turns it into
page text, then `contract_check()` gives: looks good, watch out, missing or
unclear, questions to ask, dates, each with page and exact words. It never
says "sign it" or "this is safe". Big money, personal guarantees, leases,
loans, or confusing terms go to a real lawyer in that state.

## Pricing to test
- One-time check: $99–$249
- Owner + up to 5 workers: $49/month
- Growing: $99–$149/month
- Rule: it must find several times its price, or owners will cancel.

## Build plan
1. First website version to see and shape it.
2. Test version for a few real owners: about 2–4 weeks.
3. Paid core (private accounts, workers, billing, safety, backups): about 6–12 weeks.
4. Everything polished on the website: about 3–5 months.
5. Phone app after the website works.

## Changes from the pasted draft
- `deal_check` no longer prints "Sell about None" when there is no sell price,
  and adds the months-to-payback to the sentence.
- `tax_set_aside` rejects a rate like `25` (meant `0.25`).
- `job_tracker` adds `made_money` and `over_range_by_hours`, and rejects a
  low estimate above the high one.
- `contract_check` flags blank (blurry) pages, and "due"/"cancel" no longer
  match inside other words like "residue".
