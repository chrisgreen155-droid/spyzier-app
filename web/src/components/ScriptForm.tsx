"use client";

import { useState } from "react";
import Link from "next/link";
import { FORMATS, PLATFORMS } from "@/lib/config";
import type { GeneratedScript } from "@/lib/types";
import ScriptCard from "./ScriptCard";

export default function ScriptForm({
  defaultPlatform,
  prefillTopic = "",
  prefillFormat = "hot take",
}: {
  defaultPlatform: string;
  prefillTopic?: string;
  prefillFormat?: string;
}) {
  const [topic, setTopic] = useState(prefillTopic);
  const [format, setFormat] = useState(prefillFormat);
  const [platform, setPlatform] = useState(defaultPlatform || PLATFORMS[0]);
  const [reference, setReference] = useState("");
  const isDebate = format === "debate" || format === "hot take";
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [upgrade, setUpgrade] = useState(false);
  const [script, setScript] = useState<(GeneratedScript & { title: string }) | null>(null);

  async function generate() {
    setBusy(true);
    setErr(null);
    setUpgrade(false);
    try {
      const res = await fetch("/api/script", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic, format, platform, reference: isDebate ? reference : "" }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErr(data.error || "Something went wrong.");
        if (data.upgrade) setUpgrade(true);
        return;
      }
      setScript(data.script);
    } catch {
      setErr("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="card space-y-4">
        <div>
          <label className="label">What's the video about?</label>
          <input
            className="input"
            placeholder="e.g. Jordan vs LeBron — who's the real GOAT?"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
          />
        </div>

        <div>
          <label className="label">Format</label>
          <div className="flex flex-wrap gap-2">
            {FORMATS.map((f) => (
              <button
                key={f.id}
                onClick={() => setFormat(f.id)}
                className={`chip ${format === f.id ? "chip-on" : ""}`}
                title={f.hint}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {isDebate && (
          <div>
            <label className="label">The take you&apos;re reacting to (optional)</label>
            <textarea
              className="input min-h-[80px]"
              placeholder="Describe or paste the take you disagree with — e.g. 'a video saying cardio is useless for fat loss.'"
              value={reference}
              onChange={(e) => setReference(e.target.value)}
            />
            <p className="mt-2 text-xs text-muted">
              We write <em>your</em> counter-take and steel-man their side first. To post it, use the
              platform&apos;s own Stitch / Duet / Remix (it credits them and respects their settings)
              or a short clip with your commentary — never re-upload someone&apos;s whole video.
            </p>
          </div>
        )}

        <div>
          <label className="label">Platform</label>
          <div className="flex flex-wrap gap-2">
            {PLATFORMS.map((p) => (
              <button
                key={p}
                onClick={() => setPlatform(p)}
                className={`chip ${platform === p ? "chip-on" : ""}`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>

        <button className="btn-primary w-full" disabled={busy || !topic.trim()} onClick={generate}>
          {busy ? "Writing your script..." : script ? "Regenerate" : "Write my script →"}
        </button>

        {err && (
          <div className="rounded-lg border border-hot/30 bg-hot/10 p-3 text-sm text-hot">
            {err}
            {upgrade && (
              <Link href="/pricing" className="mt-2 block font-semibold underline">
                Upgrade to Pro →
              </Link>
            )}
          </div>
        )}
      </div>

      {script && <ScriptCard s={script} />}
    </div>
  );
}
