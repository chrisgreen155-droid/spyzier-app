"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { PLATFORMS, TONES, GOALS } from "@/lib/config";

export default function Onboarding() {
  const router = useRouter();
  const supabase = createClient();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const [interests, setInterests] = useState("");
  const [platform, setPlatform] = useState<string>(PLATFORMS[0]);
  const [onCamera, setOnCamera] = useState<"face" | "faceless">("faceless");
  const [goal, setGoal] = useState<string>(GOALS[0].id);
  const [sells, setSells] = useState("");
  const [tone, setTone] = useState<string>(TONES[0]);
  const [voice, setVoice] = useState("");
  const [count, setCount] = useState("");

  const isYouTube = platform === "YouTube Shorts";

  async function save() {
    setBusy(true);
    setErr(null);
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      router.push("/login");
      return;
    }
    const parsed = parseInt(count, 10);
    const current = Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
    const { error } = await supabase.from("profiles").upsert({
      id: user.id,
      interests,
      platform,
      on_camera: onCamera,
      goal,
      sells: goal === "sell" ? sells : null,
      tone,
      voice_sample: voice || null,
      follower_count: isYouTube ? 0 : current,
      subscriber_count: isYouTube ? current : 0,
    });
    if (error) {
      setErr(error.message);
      setBusy(false);
      return;
    }
    router.push("/today");
    router.refresh();
  }

  return (
    <main className="mx-auto max-w-md px-5 pb-20">
      <header className="py-5">
        <div className="text-lg font-bold">
          Quick setup <span className="text-muted">(60 seconds)</span>
        </div>
        <p className="mt-1 text-sm text-muted">
          This is what makes your scripts sound like <em>you</em>, not a robot.
        </p>
      </header>

      <div className="space-y-6">
        <div className="card">
          <label className="label">What are you into? (your niche)</label>
          <input
            className="input"
            placeholder="e.g. NBA debates, faith, cars, cooking, personal finance"
            value={interests}
            onChange={(e) => setInterests(e.target.value)}
          />
          <p className="mt-2 text-xs text-muted">
            Pick a lane people search for. You can always change it later.
          </p>
        </div>

        <div className="card">
          <label className="label">Main platform</label>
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

        <div className="card">
          <label className="label">
            How many {isYouTube ? "subscribers" : "followers"} do you have right now?
          </label>
          <input
            className="input"
            type="number"
            min={0}
            inputMode="numeric"
            placeholder="0 is totally fine — that's the whole point"
            value={count}
            onChange={(e) => setCount(e.target.value)}
          />
          <p className="mt-2 text-xs text-muted">
            This powers your &ldquo;distance to getting paid&rdquo; tracker. Zero is welcome — we
            start from nothing.
          </p>
        </div>

        <div className="card">
          <label className="label">On camera or faceless?</label>
          <div className="flex gap-2">
            {(["faceless", "face"] as const).map((o) => (
              <button
                key={o}
                onClick={() => setOnCamera(o)}
                className={`chip ${onCamera === o ? "chip-on" : ""}`}
              >
                {o === "face" ? "I show my face" : "Faceless"}
              </button>
            ))}
          </div>
        </div>

        <div className="card">
          <label className="label">Your #1 goal right now</label>
          <div className="flex flex-wrap gap-2">
            {GOALS.map((g) => (
              <button
                key={g.id}
                onClick={() => setGoal(g.id)}
                className={`chip ${goal === g.id ? "chip-on" : ""}`}
              >
                {g.label}
              </button>
            ))}
          </div>
          {goal === "sell" && (
            <input
              className="input mt-3"
              placeholder="What do you sell? (e.g. $35 gym hoodie)"
              value={sells}
              onChange={(e) => setSells(e.target.value)}
            />
          )}
        </div>

        <div className="card">
          <label className="label">Your vibe</label>
          <div className="flex flex-wrap gap-2">
            {TONES.map((t) => (
              <button
                key={t}
                onClick={() => setTone(t)}
                className={`chip ${tone === t ? "chip-on" : ""}`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        <div className="card">
          <label className="label">
            Paste 1–2 of your own captions <span className="text-muted">(optional, powerful)</span>
          </label>
          <textarea
            className="input min-h-[90px]"
            placeholder="Paste something you've posted before so we can match how you actually talk."
            value={voice}
            onChange={(e) => setVoice(e.target.value)}
          />
        </div>

        {err && <p className="rounded-lg bg-bg p-3 text-sm text-hot">{err}</p>}

        <button className="btn-primary w-full" disabled={busy || !interests} onClick={save}>
          {busy ? "Saving..." : "Start growing →"}
        </button>
      </div>
    </main>
  );
}
