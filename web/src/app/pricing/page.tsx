import Link from "next/link";
import { PLANS } from "@/lib/config";

export default function PricingPage() {
  return (
    <div className="pb-6">
      <h1 className="text-2xl font-extrabold">Plans</h1>
      <p className="mb-5 text-sm text-muted">Start free. Upgrade when you&apos;re ready to grow faster.</p>

      <div className="space-y-4">
        <div className="card">
          <div className="flex items-center justify-between">
            <h3 className="font-bold">{PLANS.free.name}</h3>
            <span className="text-lg font-extrabold">{PLANS.free.priceLabel}</span>
          </div>
          <ul className="mt-3 space-y-1.5 text-sm text-muted">
            <li>✓ 8 scripts a month</li>
            <li>✓ Daily game plan + streak</li>
            <li>✓ Voice-matched scripts</li>
            <li className="opacity-40">✗ Hot Topics board</li>
            <li className="opacity-40">✗ Unlimited scripts</li>
          </ul>
        </div>

        <div className="card border-brand/50 bg-gradient-to-br from-brand/10 to-brand2/10">
          <div className="flex items-center justify-between">
            <h3 className="font-bold">{PLANS.pro.name}</h3>
            <span className="text-lg font-extrabold">{PLANS.pro.priceLabel}</span>
          </div>
          <ul className="mt-3 space-y-1.5 text-sm">
            <li>✓ Unlimited scripts</li>
            <li>✓ Hot Topics board (trending debates)</li>
            <li>✓ Daily game plan + streak</li>
            <li>✓ Voice-matched scripts</li>
            <li>✓ Everything in Free</li>
          </ul>
          {/* Stripe Checkout is wired in Part 2 — see README. */}
          <button className="btn-primary mt-4 w-full" disabled title="Stripe checkout — Part 2">
            Upgrade (coming soon)
          </button>
          <p className="mt-2 text-center text-xs text-muted">
            Payments are set up in Part 2 (Stripe Checkout + webhook → profiles.plan).
          </p>
        </div>
      </div>

      <Link href="/today" className="btn-ghost mt-6 w-full">
        ← Back to Today
      </Link>
    </div>
  );
}
