"use client";

import { useState } from "react";
import type { GeneratedScript } from "@/lib/types";

function CopyBtn({ text, label = "Copy" }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      className="rounded-lg border border-edge px-2.5 py-1 text-xs text-muted hover:border-brand/60 hover:text-ink"
      onClick={async () => {
        await navigator.clipboard.writeText(text);
        setDone(true);
        setTimeout(() => setDone(false), 1200);
      }}
    >
      {done ? "Copied ✓" : label}
    </button>
  );
}

export default function ScriptCard({ s }: { s: GeneratedScript & { title: string } }) {
  const full = `HOOK: ${s.hook}\n\n${s.body}\n\n${s.comment_trigger}\n\n${s.title}\n${s.hashtags
    .map((h) => (h.startsWith("#") ? h : "#" + h))
    .join(" ")}`;

  return (
    <div className="card space-y-4">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wide text-brand">Hook</span>
        <CopyBtn text={s.hook} />
      </div>
      <p className="text-lg font-bold leading-snug">{s.hook}</p>

      <div className="flex items-center justify-between border-t border-edge pt-3">
        <span className="text-xs font-semibold uppercase tracking-wide text-muted">Body</span>
        <CopyBtn text={s.body} />
      </div>
      <p className="whitespace-pre-line text-sm leading-relaxed text-ink/90">{s.body}</p>

      <div className="rounded-xl bg-bg p-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wide text-good">
            Comment trigger
          </span>
          <CopyBtn text={s.comment_trigger} />
        </div>
        <p className="mt-1 text-sm">{s.comment_trigger}</p>
      </div>

      <div>
        <span className="text-xs font-semibold uppercase tracking-wide text-muted">Title</span>
        <p className="text-sm">{s.title}</p>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {s.hashtags.map((h) => (
          <span key={h} className="rounded-full bg-bg px-2.5 py-1 text-xs text-brand">
            {h.startsWith("#") ? h : "#" + h}
          </span>
        ))}
      </div>

      {s.notes && (
        <p className="rounded-lg border border-warn/30 bg-warn/10 p-3 text-xs text-warn">
          ⚠️ {s.notes}
        </p>
      )}

      <div className="flex gap-2 border-t border-edge pt-3">
        <CopyBtn text={full} label="Copy whole script" />
      </div>
    </div>
  );
}
