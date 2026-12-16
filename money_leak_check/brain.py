"""
MONEY LEAK CHECK — STARTING BRAIN
=================================

Working name: Money Leak Check, until the final name is figured out.
A website for business owners: each owner logs in and sees only their own
business, crew, jobs, stock, and money. Website first, phone app later.
Manual numbers and uploads first; QuickBooks, Square, Shopify, Jobber, or
Housecall Pro connections later, one at a time, where access allows.

THE FIVE MONEY MISTAKES
1. Thinking sales are profit.
2. Earning money and not collecting it.
3. Letting costs rise while prices stay still.
4. Trapping cash in dead stock, quiet bills, and bad deals.
5. Putting paid hours in the wrong place.

FAIRNESS RULES (Job Tracker)
No fake exact job time for every house. Use the shop's own past jobs and a
normal range. Ask why before blaming a worker. One hard job is life; the same
gap over and over is money leaking. Fast does not count if callbacks or
safety get worse. No constant GPS in version one.

CONTRACT CHECK
A plain first read only: looks good, watch out, missing or unclear, questions
to ask, page and exact words. Not a lawyer, not legal advice, nothing
guaranteed, never "sign it" or "this is safe". The owner chooses.

WHAT THIS FILE IS AND IS NOT
Working calculations the website can call. It is NOT the finished website.
Logins, a database, payments, privacy between owners, uploads, and outside
connections must still be built and tested around these functions. Never mix
one owner's data with another owner's data. Never invent a connection,
saving, supplier quality claim, or tax answer.

The full planning notes live in money_leak_check/README.md.
"""

from __future__ import annotations

import math
import re
from dataclasses import dataclass


@dataclass
class MoneyMove:
    """One plain-English move, with the dollars attached."""

    title: str
    plain_english: str
    dollars: float


def money_kept(sales: float, costs: dict[str, float]) -> dict:
    """Sales are not profit. Show money in, costs, and what was kept."""
    total_costs = sum(float(v) for v in costs.values())
    kept = sales - total_costs
    return {
        "money_in": round(sales, 2),
        "money_out": round(total_costs, 2),
        "actually_kept": round(kept, 2),
        "plain_english": f"You brought in ${sales:,.2f} and kept ${kept:,.2f}.",
    }


def money_by_period(periods: dict[str, dict]) -> dict:
    """Daily / monthly / yearly. Each period needs sales and costs."""
    return {
        name: money_kept(float(row["sales"]), row.get("costs", {}))
        for name, row in periods.items()
    }


def unpaid_money(invoices: list[dict]) -> MoneyMove:
    """Invoices need: customer, amount, days_late, paid."""
    open_invoices = [i for i in invoices if not i.get("paid", False)]
    total = sum(float(i["amount"]) for i in open_invoices)
    oldest = max(open_invoices, key=lambda i: i.get("days_late", 0), default=None)
    detail = ""
    if oldest:
        detail = (
            f" Oldest: {oldest['customer']}, "
            f"${float(oldest['amount']):,.2f}, {oldest.get('days_late', 0)} days late."
        )
    return MoneyMove("Collect this", f"${total:,.2f} is earned but not collected.{detail}", total)


def failed_payments_and_credits(rows: list[dict]) -> MoneyMove:
    """Rows need: name, amount, kind (failed_card/missing_credit/supplier_mistake)."""
    total = sum(float(r["amount"]) for r in rows)
    names = ", ".join(r["name"] for r in rows) or "nothing flagged"
    return MoneyMove(
        "Get this money back",
        f"Failed cards, missing credits, or supplier mistakes: {names}. "
        f"About ${total:,.2f} to chase.",
        total,
    )


def price_check(current_price: float, new_cost: float, target_margin: float = 0.40) -> dict:
    """target_margin is a decimal: 0.40 means keep 40% of the price."""
    if not 0 <= target_margin < 1:
        raise ValueError("target_margin must be at least 0 and under 1")
    needed = new_cost / (1 - target_margin)
    return {
        "current_price": round(current_price, 2),
        "needed_price": round(needed, 2),
        "short_by": round(max(0.0, needed - current_price), 2),
        "plain_english": (
            f"At the new cost, the price needs to be about ${needed:,.2f} "
            f"to keep the margin you chose."
        ),
    }


def inventory_check(items: list[dict], slow_after_days: int = 90) -> list[dict]:
    """Items need: name, quantity, unit_cost, days_since_sale."""
    rows = []
    for item in items:
        cash_stuck = float(item["quantity"]) * float(item["unit_cost"])
        slow = int(item.get("days_since_sale", 0)) >= slow_after_days
        rows.append(
            {
                "name": item["name"],
                "cash_stuck": round(cash_stuck, 2),
                "slow_seller": slow,
                "plain_english": (
                    f"${cash_stuck:,.2f} is sitting in {item['name']}."
                    + (" Discount it, bundle it, or stop buying it." if slow else "")
                ),
            }
        )
    return sorted(rows, key=lambda r: r["cash_stuck"], reverse=True)


def deal_check(
    quantity: int,
    unit_cost: float,
    other_cash_costs: float,
    sell_price: float,
    expected_sales_per_month: float,
) -> dict:
    """Before buying: cash in, units to get cash back, months cash may sit."""
    total_cash = quantity * unit_cost + other_cash_costs
    units_to_recover = math.ceil(total_cash / sell_price) if sell_price > 0 else None
    months = (
        units_to_recover / expected_sales_per_month
        if units_to_recover and expected_sales_per_month > 0
        else None
    )
    if units_to_recover is None:
        plain = f"This deal takes ${total_cash:,.2f} cash. Add a sell price to see the payback."
    else:
        plain = (
            f"This deal takes ${total_cash:,.2f} cash. "
            f"Sell about {units_to_recover} just to get the cash back."
        )
        if months is not None:
            plain += f" At your expected pace that is about {months:.1f} months."
    return {
        "total_cash_in": round(total_cash, 2),
        "units_to_get_cash_back": units_to_recover,
        "about_months": round(months, 1) if months is not None else None,
        "plain_english": plain,
    }


def quiet_bills(bills: list[dict]) -> MoneyMove:
    """Bills need: name, monthly_amount, used, duplicate."""
    flagged = [b for b in bills if not b.get("used", True) or b.get("duplicate", False)]
    monthly = sum(float(b["monthly_amount"]) for b in flagged)
    names = ", ".join(b["name"] for b in flagged) or "nothing flagged"
    return MoneyMove(
        "Cut or check this",
        f"Quiet bills to check: {names}. About ${monthly:,.2f} a month.",
        monthly * 12,
    )


def tax_set_aside(profit: float, owner_chosen_rate: float) -> dict:
    """A rough set-aside only. The rate comes from the owner/tax person."""
    if not 0 <= owner_chosen_rate <= 1:
        raise ValueError("owner_chosen_rate is a decimal between 0 and 1, like 0.25")
    amount = max(0.0, profit) * owner_chosen_rate
    return {
        "rough_set_aside": round(amount, 2),
        "plain_english": (
            f"Set aside about ${amount:,.2f} for taxes at the rate you chose. "
            "This is organization, not tax filing."
        ),
    }


def supplier_true_cost(
    quantity: int,
    unit_price: float,
    shipping: float,
    import_charges: float,
    printing_and_fees: float,
) -> dict:
    """Cheap on the listing is not cheap at the door. Sample first."""
    total = quantity * unit_price + shipping + import_charges + printing_and_fees
    return {
        "total_cash": round(total, 2),
        "true_cost_each": round(total / quantity, 2) if quantity else None,
        "plain_english": (
            f"True cost is about ${total / quantity:,.2f} each. "
            "Order a sample before trusting quality."
            if quantity
            else "Quantity is missing."
        ),
    }


def schedule_check(extra_people: int, slow_hours_per_week: float, hourly_cost: float) -> MoneyMove:
    """Move hours before cutting people. Owner keeps the final call."""
    four_weeks = extra_people * slow_hours_per_week * hourly_cost * 4
    return MoneyMove(
        "Move these hours",
        (
            f"About ${four_weeks:,.2f} in four weeks is sitting in slow hours. "
            "Try moving some to the rush, then check sales, waits, and strain."
        ),
        four_weeks,
    )


CREW_PHONE_BUTTONS = [
    "Start My Day", "On my way", "Arrived", "Finding the problem",
    "Waiting on part", "Working", "Done",
]

JOB_PIECES = [
    "drive", "finding_the_problem", "getting_parts", "waiting_on_part",
    "working", "testing", "cleanup", "paperwork", "callback", "return_trip",
]


def job_tracker(
    job_name: str,
    expected_low_hours: float,
    expected_high_hours: float,
    actual_pieces: dict[str, float],
    labor_cost_per_hour: float,
    parts_cost: float,
    invoice: float,
    reason_for_gap: str = "",
    callback: bool = False,
) -> dict:
    """
    JOB TRACKER, inside Money Leak Check.

    actual_pieces example:
    {"drive": 0.5, "finding_the_problem": 0.5, "waiting_on_part": 2.0,
     "working": 1.5, "testing_cleanup_paperwork": 0.5}
    """
    if expected_low_hours > expected_high_hours:
        raise ValueError("expected_low_hours must not be more than expected_high_hours")
    actual = sum(actual_pieces.values())
    labor = actual * labor_cost_per_hour
    profit_before_overhead = invoice - labor - parts_cost
    over_by = max(0.0, actual - expected_high_hours)
    warning = ""
    if over_by:
        warning = (
            f" It ran {over_by:.1f} hours past the normal range."
            f" Reason given: {reason_for_gap or 'none yet — ask why'}."
        )
    if callback:
        warning += " There was a callback, so fast does not count as a win."
    return {
        "job": job_name,
        "expected_range_hours": [expected_low_hours, expected_high_hours],
        "actual_hours": round(actual, 2),
        "over_range_by_hours": round(over_by, 2),
        "pieces": actual_pieces,
        "labor_cost": round(labor, 2),
        "parts_cost": round(parts_cost, 2),
        "invoice": round(invoice, 2),
        "left_before_overhead": round(profit_before_overhead, 2),
        "made_money": profit_before_overhead > 0,
        "plain_english": (
            f"{job_name} should normally take {expected_low_hours:g}-"
            f"{expected_high_hours:g} hours. It took {actual:g}.{warning} "
            f"${profit_before_overhead:,.2f} was left before overhead."
        ),
    }


OWNER_WARNING_KINDS = {
    "quote_not_followed_up": "Quote not followed up",
    "extra_work_not_billed": "Extra work not billed",
    "deposit_missed": "Deposit missed",
    "callback": "Callback or warranty work",
    "missing_truck_part": "Missing truck part",
    "second_trip": "Second trip",
    "drive_time": "Drive time or bad route order",
    "overtime_creep": "Overtime creep",
    "discount_without_profit": "Discount given without seeing profit",
    "no_show": "No-show",
    "renewal": "License, insurance, permit, or renewal coming",
    "truck_maintenance": "Truck maintenance coming",
    "supplier_credit": "Supplier credit, rebate, or returned part",
    "repeat_loser": "Same customer or job type keeps losing money",
}


def owner_warnings(rows: list[dict]) -> list[dict]:
    """Small to somebody else, big to an owner. Rows: kind, detail, dollars."""
    warnings = []
    for row in rows:
        kind = row.get("kind", "")
        warnings.append(
            {
                "kind": kind,
                "plain_english": OWNER_WARNING_KINDS.get(kind, kind),
                "detail": row.get("detail", ""),
                "dollars": round(float(row.get("dollars", 0)), 2),
            }
        )
    return sorted(warnings, key=lambda r: abs(r["dollars"]), reverse=True)


def five_moves(moves: list[MoneyMove]) -> list[MoneyMove]:
    """The owner sees the five biggest plain moves first, not a wall."""
    return sorted(moves, key=lambda m: abs(m.dollars), reverse=True)[:5]


# ---------------------------------------------------------------- contracts

CONTRACT_CHECK_DISCLAIMER = (
    "First read only. This is general information, not a lawyer and not "
    "legal advice. Nothing is guaranteed. We do not choose for you. "
    "For big money, a personal guarantee, lease, loan, or confusing "
    "terms, get a real lawyer in your state before signing."
)

# The website turns screenshots, photos, PDFs, and Word files into page text
# first (OCR/document reading), then calls contract_check(). An AI summary
# layer may use this instruction, but it must show page + exact words and
# must never say "sign it" or "this is safe".
CONTRACT_CHECK_AI_INSTRUCTION = """
Read every supplied page. Give: short version, looks good, watch out,
missing or unclear, questions to ask, dates to remember. Plain English.
Every flag needs the page and exact words. Say when pages or text are
missing or blurry. Do not choose for the owner. Do not say sign it or
this is safe. This is not legal advice and nothing is guaranteed.
"""

_CONTRACT_WATCH_OUT = [
    (r"auto[- ]?renew|automatically renew", "It may renew by itself.",
     "When is the last day to cancel before it renews?"),
    (r"price (?:may|can|will) (?:increase|change)|increase (?:the )?(?:price|fees|rate)",
     "The price may go up.", "How much can the price go up, and when?"),
    (r"early termination|termination fee|cancellation fee",
     "Leaving early may cost money.", "What is the full cost if I cancel early?"),
    (r"personal(?:ly)? guarantee|personal guarantor",
     "You may be personally on the hook.", "Can the personal guarantee be removed?"),
    (r"late fee|interest of|% per month",
     "Late payment may get expensive.", "What is the exact late fee and grace period?"),
    (r"indemnif|hold harmless|attorney'?s fees|legal fees",
     "You may pay for damage or lawyers.", "Who pays if something goes wrong?"),
    (r"non[- ]?compete|non[- ]?solicit",
     "It may limit work you can do later.", "How long and how far does this limit reach?"),
    (r"unlimited liability|liable for all",
     "Your risk may have no cap.", "Can liability be capped at a clear dollar amount?"),
    (r"sole discretion|at any time without (?:cause|notice)",
     "The other side may have one-sided power.", "Can both sides get the same notice and rights?"),
    (r"all (?:data|content|work product|intellectual property).{0,40}(?:owns|owned|property of)",
     "They may own data or work.", "Do I keep my customer data and my work if I leave?"),
]

_CONTRACT_LOOKS_GOOD = [
    (r"\$\s?\d", "A dollar amount is written down."),
    (r"end date|expires on|term ends|through [A-Z][a-z]+ \d",
     "An end or expiry is mentioned."),
    (r"\bdeposit", "A deposit is mentioned."),
    (r"change order|written approval", "Extra work or changes need writing."),
    (r"cancel.{0,40}(?:days|notice)|terminate.{0,40}(?:days|notice)",
     "Cancel notice is mentioned."),
    (r"liability.{0,40}(?:limited|cap|not exceed)",
     "A liability limit is mentioned."),
]

_DATE_PATTERN = (
    r"(?:January|February|March|April|May|June|July|August|September|"
    r"October|November|December)\s+\d{1,2},?\s+\d{4}|\b\d{1,2}/\d{1,2}/\d{2,4}\b"
)


def _sentences(page: str) -> list[str]:
    return [s for s in re.split(r"(?<=[.;])\s+|\n+", page) if s.strip()]


def _contract_flags(pages: list[str], rules: list[tuple]) -> list[dict]:
    flags = []
    for page_number, page in enumerate(pages, start=1):
        sentences = _sentences(page)
        for rule in rules:
            pattern, plain = rule[0], rule[1]
            for sentence in sentences:
                if re.search(pattern, sentence, flags=re.IGNORECASE):
                    flag = {
                        "page": page_number,
                        "plain_english": plain,
                        "exact_words": sentence.strip()[:300],
                    }
                    if len(rule) > 2:
                        flag["question_to_ask"] = rule[2]
                    if flag not in flags:
                        flags.append(flag)
                    break
    return flags


def contract_check(pages: list[str], expected_pages: int | None = None) -> dict:
    """
    CONTRACT CHECK starting brain.

    pages is text the website already read from screenshots, photos, a PDF,
    or a Word file, one string per page. This keyword first read is a safety
    net under the AI summary, not legal advice and not a lawyer. It never
    chooses for the owner.
    """
    text = "\n".join(pages)
    missing = []
    if expected_pages and len(pages) < expected_pages:
        missing.append(
            f"Only {len(pages)} of {expected_pages} pages were supplied. "
            "Missing pages cannot be cleared."
        )
    for page_number, page in enumerate(pages, start=1):
        if not page.strip():
            missing.append(f"Page {page_number} has no readable text. It may be blurry or blank.")
    if not text.strip():
        missing.append("No readable contract text was supplied.")
    checks = [
        (r"\$\s?\d|total (?:cost|price)", "No clear total cost found."),
        (r"end date|expires|term ends|renew", "No clear end or renewal date found."),
        (r"\bcancel|\bterminat", "No clear way to cancel found."),
        (r"\bpayments?\b|\bdue\b|\binvoice", "No clear payment terms found."),
        (r"signature|signed|sign here", "No signature section found in supplied pages."),
    ]
    for pattern, message in checks:
        if text.strip() and not re.search(pattern, text, flags=re.IGNORECASE):
            missing.append(message)

    watch_out = _contract_flags(pages, _CONTRACT_WATCH_OUT)
    dates_to_remember = []
    for page_number, page in enumerate(pages, start=1):
        for sentence in _sentences(page):
            for found in re.findall(_DATE_PATTERN, sentence):
                dates_to_remember.append(
                    {
                        "page": page_number,
                        "date": found,
                        "exact_words": sentence.strip()[:300],
                        "add_reminder_only_if_owner_says_yes": True,
                    }
                )
    return {
        "disclaimer": CONTRACT_CHECK_DISCLAIMER,
        "pages_read": len(pages),
        "looks_good": _contract_flags(pages, _CONTRACT_LOOKS_GOOD),
        "watch_out": watch_out,
        "missing_or_unclear": missing,
        "questions_to_ask": list(dict.fromkeys(f["question_to_ask"] for f in watch_out)),
        "dates_to_remember": dates_to_remember,
        "short_version": "AI summary layer fills this from every supplied page.",
        "owner_chooses": True,
        "never_say": ["sign it", "this is safe", "guaranteed"],
    }


# ------------------------------------------------------- product reference

COMPLAINT_SOLUTIONS = {
    "price_creep": "One clear price, told before any change.",
    "paywalls": "The money answer is not locked in a surprise tier.",
    "annual_contracts": "Month to month, easy cancel.",
    "support": "Human help when money is wrong.",
    "long_setup": "Minutes, manual numbers and uploads first.",
    "data_trapped": "Owner can export all their data in one click.",
    "clutter": "Five plain moves, big phone buttons.",
    "accountant_words": "Collect this, cut this, move these hours, with dollars.",
    "painful_switch": "Add to what they already use first.",
}

SUBSCRIPTION_TEST = {
    "one_time_check": "$99-$249",
    "small_crew_monthly": 49,
    "growing_monthly": "$99-$149",
    "rule": "Find or save several times the price, or owners will cancel.",
}

RIVALS_THAT_DO_PIECES = [
    "Jobber", "Housecall Pro", "ServiceTitan", "QuickBooks", "Pulse",
    "Fathom", "Float", "BILL", "Square", "Shopify", "Sortly", "inFlow",
    "Zoho", "AI contract review tools",
]

TAX_PACKET = [
    "money in", "money out", "receipts", "rough set-aside",
    "reminders", "clean packet for the tax person",
]
