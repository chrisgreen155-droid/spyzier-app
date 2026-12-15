import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { generateScript } from "@/lib/anthropic";
import { PLANS, type PlanId } from "@/lib/config";
import type { Profile } from "@/lib/types";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const supabase = createClient();

  // --- auth ---
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  }

  // --- input ---
  let body: { topic?: string; format?: string; platform?: string; reference?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Bad request." }, { status: 400 });
  }
  const topic = (body.topic || "").trim();
  const format = (body.format || "hot take").trim();
  const reference = (body.reference || "").trim();
  if (!topic) {
    return NextResponse.json({ error: "Please enter a topic." }, { status: 400 });
  }

  // --- profile ---
  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();
  if (!profile) {
    return NextResponse.json(
      { error: "Finish your quick setup first.", redirect: "/onboarding" },
      { status: 400 }
    );
  }

  // --- plan limit (free = 8 scripts / month) ---
  const plan = ((profile as Profile).plan || "free") as PlanId;
  const limit = PLANS[plan].monthlyScripts;
  if (Number.isFinite(limit)) {
    const since = new Date();
    since.setDate(1);
    since.setHours(0, 0, 0, 0);
    const { count } = await supabase
      .from("scripts")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .gte("created_at", since.toISOString());
    if ((count ?? 0) >= limit) {
      return NextResponse.json(
        {
          error: `You've used all ${limit} free scripts this month. Upgrade for unlimited.`,
          upgrade: true,
        },
        { status: 402 }
      );
    }
  }

  // --- generate (fail gracefully if the model/API is down) ---
  let script;
  try {
    script = await generateScript(profile as Profile, {
      topic,
      format,
      platform: body.platform,
      reference,
    });
  } catch (err) {
    console.error("script generation failed:", err);
    return NextResponse.json(
      { error: "The writer is busy right now. Please try again in a moment." },
      { status: 503 }
    );
  }

  // --- save ---
  const { data: saved, error: saveErr } = await supabase
    .from("scripts")
    .insert({
      user_id: user.id,
      topic,
      format,
      platform: body.platform || profile.platform,
      hook: script.hook,
      hooks: script.hooks,
      body: script.body,
      comment_trigger: script.comment_trigger,
      lead_cta: script.lead_cta,
      title: script.title,
      hashtags: script.hashtags,
      notes: script.notes,
    })
    .select()
    .single();

  if (saveErr) {
    // Still return the script even if saving hiccups.
    return NextResponse.json({ script, saved: false });
  }

  return NextResponse.json({ script: saved, saved: true });
}
