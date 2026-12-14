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
  // Multi-hook: test which opener holds. Fall back to the single hook for old rows.
  const hooks = (s.hooks && s.hooks.length ? s.hooks : [s.hook]).filter(Boolean);
  const [sel, setSel] = useState(0);
  const primaryHook = hooks[sel] ?? s.hook ?? "";

  const full = `HOOK: ${primaryHook}\n\n${s.body}\n\n${s.comment_trigger}${
    s.lead_cta ? "\n\n" + s.lead_cta : ""
  }\n\n${s.title}\n${s.hashtags.map((h) => (h.startsWith("#") ? h : "#" + h)).join(" ")}`;

  return (
    <div className="card space-y-4">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wide text-brand">
          {hooks.length > 1 ? `Hooks — tap one to test (${hooks.length})` : "Hook"}
        </span>
        <CopyBtn text={primaryHook} />
      </div>

      {hooks.length > 1 ? (
        <div className="space-y-2">
          {hooks.map((h, i) => (
            <button
              key={i}
              onClick={() => setSel(i)}
              className={`block w-full rounded-xl border p-3 text-left leading-snug transition ${
                i === sel
                  ? "border-brand bg-brand/10 text-ink font-bold"
                  : "border-edge text-ink/80 hover:border-brand/50"
              }`}
            >
              <span className="mr-2 text-xs text-muted">{i + 1}</span>
              {h}
            </button>
          ))}
          <p className="text-xs text-muted">
            Try the one you like first. If it flops, post the same video with hook #2 — testing hooks
            is the fastest way to learn what your audience stops for.
          </p>
        </div>
      ) : (
        <p className="text-lg font-bold leading-snug">{primaryHook}</p>
      )}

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

      {s.lead_cta ? (
        <div className="rounded-xl border border-brand/30 bg-brand/5 p-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-brand">
              Lead capture (turn views into DMs)
            </span>
            <CopyBtn text={s.lead_cta} />
          </div>
          <p className="mt-1 text-sm">{s.lead_cta}</p>
        </div>
      ) : null}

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
