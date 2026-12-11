import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { PLANS, type PlanId } from "@/lib/config";

type Topic = {
  id: string;
  title: string;
  category: string | null;
  source: string | null;
  first_seen: string;
  heat_score: number | null;
};

function ageLabel(iso: string): { label: string; stale: boolean } {
  const hours = (Date.now() - new Date(iso).getTime()) / 36e5;
  if (hours < 1) return { label: "just now", stale: false };
  if (hours < 48) return { label: `${Math.round(hours)}h old`, stale: false };
  const days = Math.round(hours / 24);
  return { label: `${days}d old`, stale: true };
}

function bucket(t: Topic): "hot" | "cooling" | "evergreen" {
  const h = (Date.now() - new Date(t.first_seen).getTime()) / 36e5;
  if (t.category === "evergreen") return "evergreen";
  if (h < 24) return "hot";
  return "cooling";
}

export default async function TopicsPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { data: profile } = await supabase
    .from("profiles")
    .select("plan")
    .eq("id", user!.id)
    .single();
  const plan = ((profile?.plan as PlanId) || "free") as PlanId;

  // Paywall: hot topics is a Pro feature (your spec).
  if (!PLANS[plan].hotTopics) {
    return (
      <div className="pb-6">
        <h1 className="mb-1 text-2xl font-extrabold">🔥 Hot Topics</h1>
        <div className="card mt-4 text-center">
          <p className="text-4xl">🔒</p>
          <h3 className="mt-3 font-bold">Hot Topics is a Pro feature</h3>
          <p className="mt-1 text-sm text-muted">
            Jump on trending debates while they&apos;re fresh, with a freshness label on every one.
          </p>
          <Link href="/pricing" className="btn-primary mt-4 inline-flex">
            Upgrade to Pro →
          </Link>
        </div>
      </div>
    );
  }

  const { data: topicsRaw } = await supabase
    .from("topics")
    .select("*")
    .order("heat_score", { ascending: false })
    .limit(60);
  const topics = (topicsRaw || []) as Topic[];

  const groups = {
    hot: topics.filter((t) => bucket(t) === "hot"),
    cooling: topics.filter((t) => bucket(t) === "cooling"),
    evergreen: topics.filter((t) => bucket(t) === "evergreen"),
  };

  const section = (title: string, emoji: string, list: Topic[]) =>
    list.length > 0 && (
      <div key={title}>
        <h2 className="mb-2 mt-5 text-sm font-bold text-muted">
          {emoji} {title}
        </h2>
        <div className="space-y-2">
          {list.map((t) => {
            const age = ageLabel(t.first_seen);
            const isPolitics = (t.category || "").toLowerCase().includes("polit");
            return (
              <div key={t.id} className="card">
                <div className="flex items-center gap-2 text-xs text-muted">
                  {t.category && <span className="rounded-full bg-bg px-2 py-0.5">{t.category}</span>}
                  <span className={age.stale ? "text-warn" : ""}>
                    {age.stale ? "⚠️ " : ""}
                    {age.label}
                  </span>
                  {t.source && <span className="ml-auto">{t.source}</span>}
                </div>
                <p className="mt-2 font-semibold">{t.title}</p>
                {isPolitics && (
                  <p className="mt-1 text-xs text-warn">
                    Political topic — use verified facts only, present both sides.
                  </p>
                )}
                <Link
                  href={`/create?topic=${encodeURIComponent(t.title)}&format=debate`}
                  className="btn-ghost mt-3 w-full"
                >
                  Write my script →
                </Link>
              </div>
            );
          })}
        </div>
      </div>
    );

  return (
    <div className="pb-6">
      <h1 className="text-2xl font-extrabold">🔥 Hot Topics</h1>
      <p className="mb-1 text-sm text-muted">
        Jump on it while it&apos;s fresh. Anything over 48h is flagged.
      </p>

      {topics.length === 0 ? (
        <div className="card mt-4 text-center text-sm text-muted">
          No topics yet. The refresh job (Part 2) fills this board every few hours. See the README
          for the YouTube / Google Trends setup.
        </div>
      ) : (
        <>
          {section("Hot now", "🔥", groups.hot)}
          {section("Cooling off", "🌤️", groups.cooling)}
          {section("Evergreen", "🌲", groups.evergreen)}
        </>
      )}
    </div>
  );
}
