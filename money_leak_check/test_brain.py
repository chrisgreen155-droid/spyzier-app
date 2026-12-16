import unittest

from money_leak_check.brain import (
    MoneyMove, contract_check, deal_check, five_moves, inventory_check,
    job_tracker, money_by_period, money_kept, owner_warnings, price_check,
    quiet_bills, supplier_true_cost, tax_set_aside, unpaid_money,
)


class MoneyTests(unittest.TestCase):
    def test_money_kept(self):
        r = money_kept(10000, {"parts": 4000, "labor": 3500})
        self.assertEqual(r["actually_kept"], 2500)
        self.assertEqual(money_by_period({"day": {"sales": 100}})["day"]["actually_kept"], 100)

    def test_unpaid(self):
        m = unpaid_money([
            {"customer": "A", "amount": 500, "days_late": 10},
            {"customer": "B", "amount": 300, "days_late": 45},
            {"customer": "C", "amount": 999, "paid": True},
        ])
        self.assertEqual(m.dollars, 800)
        self.assertIn("Oldest: B", m.plain_english)

    def test_price_check(self):
        r = price_check(100, 66, 0.40)
        self.assertEqual(r["needed_price"], 110)
        self.assertEqual(r["short_by"], 10)
        with self.assertRaises(ValueError):
            price_check(100, 50, 1.0)

    def test_inventory_sorted_and_slow(self):
        rows = inventory_check([
            {"name": "filters", "quantity": 10, "unit_cost": 5, "days_since_sale": 10},
            {"name": "coils", "quantity": 4, "unit_cost": 200, "days_since_sale": 120},
        ])
        self.assertEqual(rows[0]["name"], "coils")
        self.assertTrue(rows[0]["slow_seller"])

    def test_deal_check(self):
        r = deal_check(100, 10, 200, 25, 12)
        self.assertEqual(r["units_to_get_cash_back"], 48)
        self.assertEqual(r["about_months"], 4.0)
        r0 = deal_check(100, 10, 0, 0, 12)
        self.assertIsNone(r0["units_to_get_cash_back"])
        self.assertNotIn("None", r0["plain_english"])

    def test_quiet_bills_and_tax(self):
        m = quiet_bills([{"name": "Old app", "monthly_amount": 30, "used": False},
                         {"name": "Phone", "monthly_amount": 80}])
        self.assertEqual(m.dollars, 360)
        self.assertEqual(tax_set_aside(-5, 0.25)["rough_set_aside"], 0)
        with self.assertRaises(ValueError):
            tax_set_aside(1000, 25)

    def test_supplier(self):
        self.assertEqual(supplier_true_cost(100, 2, 50, 30, 20)["true_cost_each"], 3.0)
        self.assertIsNone(supplier_true_cost(0, 2, 1, 1, 1)["true_cost_each"])

    def test_job_tracker(self):
        r = job_tracker("AC repair", 2, 3, {"drive": 0.5, "waiting_on_part": 2, "working": 1.5},
                        40, 150, 450, callback=True)
        self.assertEqual(r["actual_hours"], 4)
        self.assertEqual(r["left_before_overhead"], 140)
        self.assertIn("ask why", r["plain_english"])
        self.assertIn("callback", r["plain_english"])
        self.assertTrue(r["made_money"])

    def test_five_moves_and_warnings(self):
        moves = [MoneyMove(str(i), "", i) for i in range(8)]
        self.assertEqual([m.dollars for m in five_moves(moves)], [7, 6, 5, 4, 3])
        w = owner_warnings([{"kind": "no_show", "dollars": 50},
                            {"kind": "callback", "dollars": 300}])
        self.assertEqual(w[0]["plain_english"], "Callback or warranty work")


class ContractTests(unittest.TestCase):
    def test_flags_with_page_and_words(self):
        pages = [
            "This agreement will automatically renew each year. Total cost is $4,000.",
            "Owner gives a personal guarantee. Payment due March 1, 2027. Signature: ____",
        ]
        r = contract_check(pages, expected_pages=3)
        kinds = {f["plain_english"]: f["page"] for f in r["watch_out"]}
        self.assertEqual(kinds["It may renew by itself."], 1)
        self.assertEqual(kinds["You may be personally on the hook."], 2)
        self.assertTrue(any("Only 2 of 3" in m for m in r["missing_or_unclear"]))
        self.assertEqual(r["dates_to_remember"][0]["date"], "March 1, 2027")
        self.assertTrue(r["owner_chooses"])

    def test_empty(self):
        r = contract_check([])
        self.assertIn("No readable contract text was supplied.", r["missing_or_unclear"])

    def test_due_not_matched_inside_words(self):
        r = contract_check(["The residue procedure applies. Cancel with 30 days notice."])
        self.assertIn("No clear payment terms found.", r["missing_or_unclear"])


if __name__ == "__main__":
    unittest.main()
