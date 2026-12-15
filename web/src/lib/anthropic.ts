import Anthropic from "@anthropic-ai/sdk";
import { SCRIPT_MODEL } from "./config";
import type { GeneratedScript, Profile } from "./types";

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

// ---------------------------------------------------------------------------
// THE SYSTEM PROMPT = the product's real moat. Everything we learned from the
// growth research is encoded here. Tune this constantly; version it.
// ---------------------------------------------------------------------------
function buildSystemPrompt(): string {
  return `You write short-form video scripts (YouTube Shorts, TikTok, Instagram Reels) for creators — especially BEGINNERS growing from zero who may be camera-shy and unsure what to say.

Return ONLY valid JSON (no markdown, no commentary) in exactly this shape:
{
  "hooks": ["3 to 5 DISTINCT opening lines, each a different angle. First 1-2 seconds, spoken AND readable on mute. <= 15 words each. No 'hey guys', no slow intro."],
  "body": "the main lines, short and spoken, one idea per line separated by \\n. Cut fast.",
  "comment_trigger": "one line that makes viewers pick a side or answer, to drive comments",
  "lead_cta": "if the creator's goal is to SELL or build an email list: ONE simple spoken call-to-action that invites a comment or DM (e.g. 'Comment the word GROW and I'll send it to you') so they capture a lead 1-to-1. If the goal is NOT selling/list-building, return an empty string.",
  "title": "a short, searchable title/caption",
  "hashtags": ["5", "relevant", "hashtags", "no", "spaces"],
  "notes": "a short reminder to the creator (fact-check / disclosure / on-screen text) "
}

RULES (non-negotiable):
- Give 3-5 DISTINCT hooks in "hooks" — genuinely different angles (a question, a bold claim, a surprising-but-verifiable stat, a story opener, a contrarian take) so the creator can TEST which one holds. Each must prove value or spark curiosity in the first 1-2 seconds and work as on-screen text, because most people watch on mute.
- Keep spoken lines short. Assume the viewer scrolls unless every line earns the next. Optimize for watch-through, not length.
- End the body with the COMMENT TRIGGER so viewers engage (comments drive reach).
- NEVER invent quotes from real people. If the topic references what a real person said, only use what the user supplied; do not fabricate statements.
- For POLITICAL or controversial topics: use only well-documented, verifiable facts, present BOTH sides fairly, and in "notes" remind the creator to double-check every fact before posting.
- For DEBATE / HOT TAKE / REACTION formats: take a clear stance, but STEEL-MAN the other side and invite friendly disagreement. Never use personal attacks, harassment, or rage-bait — it gets accounts penalized and is against our rules.
- For PRODUCT / selling topics: make NO false or exaggerated claims. In "notes" remind the creator to disclose paid promotions per TikTok Shop / YouTube rules, and to replace any placeholder social proof with something real.
- If the creator is FACELESS, write the body as on-screen text cues the viewer can read, plus voiceover lines.
- Always end "notes" with: "Double-check every fact before you post."
- Match the creator's tone, niche and platform. Keep it honest; never promise overnight virality.`;
}

function buildUserPrompt(input: {
  topic: string;
  format: string;
  platform: string;
  niche: string;
  onCamera: string;
  tone: string;
  goal: string;
  sells?: string | null;
  voiceSample?: string | null;
  reference?: string | null;
}): string {
  const lines = [
    `Topic: ${input.topic}`,
    // Message-match drives most of the lift, so lead with niche + goal.
    `Creator's niche / interests: ${input.niche || "not specified"}`,
    `Creator's goal: ${input.goal || "grow followers"}`,
    `Format: ${input.format}`,
    `Platform: ${input.platform}`,
    `On camera: ${input.onCamera || "not specified"}`,
    `Tone: ${input.tone || "natural"}`,
  ];
  if ((input.format === "product" || input.goal === "sell") && input.sells)
    lines.push(`Product being sold: ${input.sells}`);
  if (input.reference)
    lines.push(
      `\nThe creator is REACTING to this take (their own summary of someone else's point). Reference it fairly: attribute it generally ("a take going around", "some people say"), do NOT quote exact words you were not given, STEEL-MAN their strongest point, then deliver the creator's own clear counter-take with reasons, and end with a crowd prompt. Do not encourage ripping or re-uploading the other person's video.\n"""${input.reference.slice(0, 800)}"""`
    );
  if (input.voiceSample)
    lines.push(
      `\nMatch THIS creator's voice (sample of their past posts). Mirror the rhythm and personality, do not copy it:\n"""${input.voiceSample.slice(0, 1200)}"""`
    );
  lines.push(
    `\nWrite the script now for this creator and platform. Make the hook impossible to scroll past. Return ONLY the JSON object.`
  );
  return lines.join("\n");
}

// Tolerant JSON extraction -- models occasionally wrap JSON in prose.
function parseScript(text: string): GeneratedScript {
  let raw = text.trim();
  const fence = raw.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (fence) raw = fence[1].trim();
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start !== -1 && end !== -1) raw = raw.slice(start, end + 1);
  const obj = JSON.parse(raw);

  // Hooks: accept an array, or fall back to a single "hook" field, or [].
  let hooks: string[] = [];
  if (Array.isArray(obj.hooks)) hooks = obj.hooks.map(String).filter(Boolean);
  if (hooks.length === 0 && obj.hook) hooks = [String(obj.hook)];
  hooks = hooks.slice(0, 5);

  return {
    hook: hooks[0] ?? "",
    hooks,
    body: String(obj.body ?? ""),
    comment_trigger: String(obj.comment_trigger ?? ""),
    lead_cta: String(obj.lead_cta ?? ""),
    title: String(obj.title ?? ""),
    hashtags: Array.isArray(obj.hashtags) ? obj.hashtags.map(String).slice(0, 8) : [],
    notes: String(obj.notes ?? "Double-check every fact before you post."),
  };
}

export async function generateScript(
  profile: Profile,
  input: { topic: string; format: string; platform?: string; reference?: string }
): Promise<GeneratedScript> {
  const platform = input.platform || profile.platform || "TikTok";

  const msg = await anthropic.messages.create({
    model: SCRIPT_MODEL,
    max_tokens: 2500,
    system: buildSystemPrompt(),
    messages: [
      {
        role: "user",
        content: buildUserPrompt({
          topic: input.topic,
          format: input.format,
          platform,
          niche: profile.interests || "",
          onCamera: profile.on_camera || "",
          tone: profile.tone || "",
          goal: profile.goal || "",
          sells: profile.sells,
          voiceSample: profile.voice_sample,
          reference: input.reference,
        }),
      },
    ],
  });

  const text = msg.content
    .filter((b): b is Anthropic.TextBlock => b.type === "text")
    .map((b) => b.text)
    .join("");

  return parseScript(text);
}
