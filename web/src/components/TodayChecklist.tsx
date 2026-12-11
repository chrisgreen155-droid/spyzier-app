"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Progress = { posted: boolean; replied_comments: boolean; left_comments: boolean };

const ITEMS: { key: keyof Progress; label: string }[] = [
  { key: "posted", label: "Post today's video" },
  { key: "replied_comments", label: "Reply to every comment in the first 60 minutes" },
  { key: "left_comments", label: "Leave 10 thoughtful comments on fresh videos in your niche" },
];

export default function TodayChecklist({ initial }: { initial: Progress }) {
  const supabase = createClient();
  const [state, setState] = useState<Progress>(initial);
  const [saving, setSaving] = useState(false);

  async function toggle(key: keyof Progress) {
    const next = { ...state, [key]: !state[key] };
    setState(next);
    setSaving(true);
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      await supabase.from("daily_progress").upsert(
        {
          user_id: user.id,
          day: new Date().toISOString().slice(0, 10),
          ...next,
        },
        { onConflict: "user_id,day" }
      );
    }
    setSaving(false);
  }

  const done = ITEMS.filter((i) => state[i.key]).length;

  return (
    <div className="card">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="font-bold">Today&apos;s checklist</h3>
        <span className="text-xs text-muted">
          {done}/{ITEMS.length} {saving ? "· saving…" : ""}
        </span>
      </div>
      <div className="space-y-2">
        {ITEMS.map((i) => (
          <button
            key={i.key}
            onClick={() => toggle(i.key)}
            className="flex w-full items-start gap-3 rounded-xl border border-edge bg-bg p-3 text-left"
          >
            <span
              className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                state[i.key] ? "border-good bg-good/20 text-good" : "border-edge text-transparent"
              }`}
            >
              ✓
            </span>
            <span className={`text-sm ${state[i.key] ? "text-muted line-through" : "text-ink"}`}>
              {i.label}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
