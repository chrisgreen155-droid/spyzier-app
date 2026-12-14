// Shapes that mirror the Supabase tables (see supabase/schema.sql).

export type Profile = {
  id: string;
  interests: string | null;
  platform: string | null;
  on_camera: string | null; // "face" | "faceless"
  goal: string | null;
  sells: string | null;
  tone: string | null;
  voice_sample: string | null;
  follower_count: number | null; // for the "distance to getting paid" dashboard
  subscriber_count: number | null; // YouTube uses subscribers for its thresholds
  plan: "free" | "pro";
  created_at: string;
};

export type Script = {
  id: string;
  user_id: string;
  topic: string;
  format: string;
  platform: string;
  hook: string;
  hooks?: string[] | null; // 3-5 alternative opening hooks to test
  body: string;
  comment_trigger: string;
  lead_cta?: string | null; // comment/DM lead-capture line (sell/list goals)
  title: string;
  hashtags: string[];
  notes: string | null; // fact-check reminder / disclosure note
  created_at: string;
};

// The structured object the /api/script route returns and stores.
export type GeneratedScript = {
  hook: string; // primary hook = hooks[0]; kept for backward compatibility
  hooks: string[]; // 3-5 distinct hooks the creator can test
  body: string;
  comment_trigger: string;
  lead_cta: string; // single verbal CTA -> comment/DM lead capture ("" if N/A)
  title: string;
  hashtags: string[];
  notes: string;
};
