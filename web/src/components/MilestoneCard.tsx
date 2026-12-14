import { MONETIZATION, ZERO_FOLLOWER_PATH, nextMilestone } from "@/lib/config";

// The hero: turns abstract growth into a money milestone. Shows the next
// payout unlock for the user's platform and exactly how far away it is.
export default function MilestoneCard({
  platform,
  followers,
  subscribers,
}: {
  platform: string;
  followers: number;
  subscribers: number;
}) {
  const next = nextMilestone(platform, followers, subscribers);
  const hasData = Boolean(MONETIZATION[platform]);
  const pct = next ? Math.min(100, Math.round((next.current / next.milestone.target) * 100)) : 0;

  return (
    <div className="card space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wide text-brand">
          Distance to getting paid
        </span>
        <span className="text-xs text-muted">{platform}</span>
      </div>

      {next ? (
        <div className="space-y-2">
          <div className="flex items-end justify-between">
            <div>
              <div className="text-2xl font-extrabold">{next.milestone.label}</div>
              <div className="text-xs text-muted">
                {next.current.toLocaleString()} / {next.milestone.target.toLocaleString()}{" "}
                {next.milestone.metric}
              </div>
            </div>
            <div className="text-right">
              <div className="text-xl font-bold text-brand">{next.remaining.toLocaleString()}</div>
              <div className="text-xs text-muted">to go</div>
            </div>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-bg">
            <div className="h-full rounded-full bg-brand" style={{ width: `${pct}%` }} />
          </div>
          {next.milestone.note && (
            <p className="text-xs text-muted">Also needs: {next.milestone.note}.</p>
          )}
        </div>
      ) : hasData ? (
        <p className="text-sm font-semibold text-good">
          🎉 You&apos;ve passed every payout threshold we track for {platform}. Now diversify your
          income so you&apos;re not renting it from one platform.
        </p>
      ) : (
        <p className="text-sm text-muted">Add your {platform} numbers to see your next payout milestone.</p>
      )}

      <p className="rounded-lg border border-brand/20 bg-brand/5 p-3 text-xs">💡 {ZERO_FOLLOWER_PATH}</p>
      <p className="text-xs text-muted">
        Thresholds move and vary by region — always verify on the platform before you count on them.
      </p>
    </div>
  );
}
