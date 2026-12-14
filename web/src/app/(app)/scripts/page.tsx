import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import ScriptCard from "@/components/ScriptCard";
import type { Script } from "@/lib/types";

export default async function ScriptsPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { data: scripts } = await supabase
    .from("scripts")
    .select("*")
    .eq("user_id", user!.id)
    .order("created_at", { ascending: false })
    .limit(50);

  const list = (scripts || []) as Script[];

  return (
    <div className="space-y-5 pb-6">
      <h1 className="text-2xl font-extrabold">Saved scripts</h1>

      {list.length === 0 ? (
        <div className="card text-center">
          <p className="text-muted">No scripts yet.</p>
          <Link href="/create" className="btn-primary mt-4 inline-flex">
            Write your first →
          </Link>
        </div>
      ) : (
        list.map((s) => (
          <div key={s.id} className="space-y-2">
            <div className="flex items-center gap-2 text-xs text-muted">
              <span className="rounded-full bg-card px-2 py-0.5">{s.platform}</span>
              <span className="rounded-full bg-card px-2 py-0.5">{s.format}</span>
              <span className="ml-auto">{new Date(s.created_at).toLocaleDateString()}</span>
            </div>
            <ScriptCard
              s={{
                hook: s.hook,
                hooks: s.hooks || [],
                body: s.body,
                comment_trigger: s.comment_trigger,
                lead_cta: s.lead_cta || "",
                title: s.title,
                hashtags: s.hashtags || [],
                notes: s.notes || "",
              }}
            />
          </div>
        ))
      )}
    </div>
  );
}
