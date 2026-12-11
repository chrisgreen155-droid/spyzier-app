import Anthropic from "@anthropic-ai/sdk";
import { SCRIPT_MODEL } from "./config";
import type { GeneratedScript, Profile } from "./types";

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

// ---------------------------------------------------------------------------
// THE SYSTEM PROMPT = the product's real moat. Everything we learned from the
// growth research is encoded here. Tune this constantly; version it.
// ---------------------------------------------------------------------------
function buildSystemPrompt(): string {
  return `You write 30-second YouTube Shorts and TikTok scripts for BEGINNERS who are growing from zero.

Return ONLY valid JSON (no markdown, no commentary) in exactly this shape:
{
  "hook": "the first 1-2 seconds, spoken + strong. <= 15 words. No 'hey guys', no intro.",
  "body": "the main lines, short and spoken, one idea per line separated by \\n. Cut fast.",
  "comment_trigger": "one line that makes viewers pick a side or answer, to drive comments",
  "title": "a short, searchable title/caption",
  "hashtags": ["5", "relevant", "hashtags", "no", "spaces"],
  "notes": "a short reminder to the creator (fact-check / disclosure / on-screen text) "
}

RULES (non-negotiable):
- The HOOK must prove value or spark curiosity in the first 1-2 seconds. Most people watch on mute, so the hook must also work as on-screen text.
- Keep spoken lines short. Assume the viewer will scroll unless every line earns the next.
- End the body with the COMMENT TRIGGER so viewers engage (comments drive reach).
- NEVER invent quotes from real people. If the topic references what a real person said, only use what the user supplied; do not fabricate statements.
- For POLITICAL topics: use only well-documented, verifiable facts, present BOTH sides fairly, and in "notes" remind the creator to double-check every fact before posting.
- For PRODUCT topics: make NO false or exaggerated claims. In "notes" remind the creator to disclose paid promotions per TikTok Shop / YouTube rules, and to replace any placeholder social proof with something real.
- If the creator is FACELESS, write the body as on-screen text cues the viewer can read, plus voiceover lines.
- Always end "notes" with: "Double-check every fact before you post."
- Match the creator's tone and platform. Keep it honest; never promise overnight virality.`;
}

function buildUserPrompt(input: {
  topic: string;
  format: string;
  platform: string;
  onCamera: string;
  tone: string;
  goal: string;
  sells?: string | null;
  voiceSample?: string | null;
}): string {
  const lines = [
    `Topic: ${input.topic}`,
    `Format: ${input.format}`,
    `Platform: ${input.platform}`,
    `On camera: ${input.onCamera || "not specified"}`,
    `Tone: ${input.tone || "natural"}`,
    `Creator's goal: ${input.goal || "grow followers"}`,
  ];
  if (input.format === "product" && input.sells) lines.push(`Product being sold: ${input.sells}`);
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
  return {
    hook: String(obj.hook ?? ""),
    body: String(obj.body ?? ""),
    comment_trigger: String(obj.comment_trigger ?? ""),
    title: String(obj.title ?? ""),
    hashtags: Array.isArray(obj.hashtags) ? obj.hashtags.map(String).slice(0, 8) : [],
    notes: String(obj.notes ?? "Double-check every fact before you post."),
  };
}

export async function generateScript(
  profile: Profile,
  input: { topic: string; format: string; platform?: string }
): Promise<GeneratedScript> {
  const platform = input.platform || profile.platform || "TikTok";

  const msg = await anthropic.messages.create({
    model: SCRIPT_MODEL,
    max_tokens: 2000,
    system: buildSystemPrompt(),
    messages: [
      {
        role: "user",
        content: buildUserPrompt({
          topic: input.topic,
          format: input.format,
          platform,
          onCamera: profile.on_camera || "",
          tone: profile.tone || "",
          goal: profile.goal || "",
          sells: profile.sells,
          voiceSample: profile.voice_sample,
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
