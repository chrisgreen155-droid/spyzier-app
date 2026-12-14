import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { BEST_TIMES } from "@/lib/config";
import TodayChecklist from "@/components/TodayChecklist";
import MilestoneCard from "@/components/MilestoneCard";

// Simple, honest "recommended topic" for v1: rotate a prompt built from the
// user's niche. Part 2 replaces this with the live Hot Topics board.
function recommendedTopic(interests: string): string {
  const seeds = [
    `The most underrated take in ${interests}`,
    `${interests}: the debate everyone's having right now`,
    `One thing beginners get wrong about ${interests}`,
    `Hot take about ${interests} that'll split the comments`,
    `The ${interests} question nobody can agree on`,
  ];
  const i = new Date().getDate() % seeds.length;
  return seeds[i];
}

function computeStreak(days: string[]): number {
  // days = sorted desc list of YYYY-MM-DD where posted=true
  const set = new Set(days);
  let streak = 0;
  const d = new Date();
  // allow today to not be done yet: start counting from today backwards
  for (let i = 0; i < 400; i++) {
    const key = d.toISOString().slice(0, 10);
    if (set.has(key)) {
      streak++;
    } else if (i === 0) {
      // today not done yet — keep checking yesterday
    } else {
      break;
    }
    d.setDate(d.getDate() - 1);
  }
  return streak;
}

export default async function TodayPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: profile } = await supabase
    .from("profiles")
    .select("interests, platform, follower_count, subscriber_count")
    .eq("id", user!.id)
    .single();

  const today = new Date().toISOString().slice(0, 10);
  const { data: todayRow } = await supabase
    .from("daily_progress")
    .select("posted, replied_comments, left_comments")
    .eq("user_id", user!.id)
    .eq("day", today)
    .maybeSingle();

  const { data: postedDays } = await supabase
    .from("daily_progress")
    .select("day")
    .eq("user_id", user!.id)
    .eq("posted", true)
    .order("day", { ascending: false })
    .limit(400);

  const streak = computeStreak((postedDays || []).map((r) => r.day as string));
  const interests = profile?.interests || "your niche";
  const platform = profile?.platform || "TikTok";
  const followers = profile?.follower_count ?? 0;
  const subscribers = profile?.subscriber_count ?? 0;
  const topic = recommendedTopic(interests);

  return (
    <div className="space-y-5 pb-6">
      <div>
        <h1 className="text-2xl font-extrabold">Today</h1>
        <p className="text-sm text-muted">Show up today. That&apos;s the whole game.</p>
      </div>

      {/* streak */}
      <div className="card flex items-center justify-between bg-gradient-to-br from-brand/10 to-brand2/10">
        <div>
          <div className="text-3xl font-extrabold">🔥 {streak}</div>
          <div className="text-xs text-muted">day streak</div>
        </div>
        <div className="text-right text-xs text-muted">
          Consistency beats everything.
          <br />
          Aim for 3–5 posts a week.
        </div>
      </div>

      {/* distance to getting paid — the hero */}
      <MilestoneCard platform={platform} followers={followers} subscribers={subscribers} />

      {/* recommended topic */}
      <div className="card">
        <span className="text-xs font-semibold uppercase tracking-wide text-brand">
          Today&apos;s topic idea
        </span>
        <p className="mt-1 text-lg font-bold">{topic}</p>
        <Link
          href={`/create?topic=${encodeURIComponent(topic)}&format=debate`}
          className="btn-primary mt-3 w-full"
        >
          Write my script →
        </Link>
      </div>

      {/* best time */}
      <div className="card">
        <span className="text-xs font-semibold uppercase tracking-wide text-muted">
          Best time to post ({platform})
        </span>
        <p className="mt-1 font-semibold">{BEST_TIMES[platform] || "Check your own analytics"}</p>
        <p className="mt-1 text-xs text-muted">
          Starting point only — your own analytics beat any generic chart. Check when your followers
          are active.
        </p>
      </div>

      <TodayChecklist
        initial={{
          posted: todayRow?.posted ?? false,
          replied_comments: todayRow?.replied_comments ?? false,
          left_comments: todayRow?.left_comments ?? false,
        }}
      />
    </div>
  );
}
