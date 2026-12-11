// ---------------------------------------------------------------------------
// Central config. Change models / limits / options here in ONE place.
// ---------------------------------------------------------------------------

// Model IDs. Your original spec said claude-sonnet-4-5 (now retired). These are
// the current equivalents (verified Dec 2026). Scripts use a Sonnet-class model
// for quality; the comment helper (Part 2) uses cheap Haiku. Override via env.
//
// Cost reference (per 1M tokens, Anthropic API, Dec 2026):
//   claude-sonnet-5-5  $2 in / $10 out   <- scripts
//   claude-haiku-5-5   $0.10 in / $0.50 out <- comment replies, bulk
//   claude-opus-5-5    $4 in / $20 out   <- highest quality (optional)
// A 30-sec script is ~1-2k tokens total => roughly $0.01-0.03 each on Sonnet.
export const SCRIPT_MODEL = process.env.SCRIPT_MODEL || "claude-sonnet-5-5";
export const COMMENT_MODEL = process.env.COMMENT_MODEL || "claude-haiku-5-5";

export type PlanId = "free" | "pro";

export const PLANS: Record<
  PlanId,
  { name: string; monthlyScripts: number; hotTopics: boolean; priceLabel: string }
> = {
  free: { name: "Free", monthlyScripts: 8, hotTopics: false, priceLabel: "$0" },
  pro: { name: "Pro", monthlyScripts: Infinity, hotTopics: true, priceLabel: "$19/mo" },
};

export const PLATFORMS = [
  "TikTok",
  "YouTube Shorts",
  "Instagram Reels",
  "Facebook Reels",
  "Snapchat Spotlight",
  "X (Twitter)",
  "LinkedIn",
] as const;
export type Platform = (typeof PLATFORMS)[number];

export const FORMATS = [
  { id: "debate", label: "Debate / Battle", hint: "Pick-a-side take that drives comments" },
  { id: "hot take", label: "Hot take", hint: "Strong opinion, fairly argued" },
  { id: "story", label: "Story", hint: "Short personal or narrative arc" },
  { id: "how-to", label: "How-to / Tip", hint: "Teach one useful thing fast" },
  { id: "product", label: "Sell a product", hint: "Honest 30-sec product script" },
] as const;
export type FormatId = (typeof FORMATS)[number]["id"];

export const TONES = ["Hype", "Funny", "Calm", "Educational", "Bold"] as const;

export const GOALS = [
  { id: "followers", label: "Grow followers" },
  { id: "youtube", label: "Drive people to my YouTube" },
  { id: "email", label: "Build an email list" },
  { id: "sell", label: "Sell a product" },
] as const;

// Best-time-to-post starting points. HONEST DEFAULT: these are generic starting
// points, not guarantees. Once a user connects analytics, replace per user.
export const BEST_TIMES: Record<string, string> = {
  TikTok: "7-9 PM on weekdays (your local time)",
  "YouTube Shorts": "12-3 PM or 7-10 PM",
  "Instagram Reels": "9-11 AM or 6-8 PM",
  "Facebook Reels": "1-4 PM",
  "Snapchat Spotlight": "7-10 PM",
  "X (Twitter)": "8-10 AM or 6-9 PM",
  LinkedIn: "8-10 AM on weekdays",
};
