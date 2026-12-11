import { createClient } from "@/lib/supabase/server";
import ScriptForm from "@/components/ScriptForm";

export default async function CreatePage({
  searchParams,
}: {
  searchParams: { topic?: string; format?: string };
}) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { data: profile } = await supabase
    .from("profiles")
    .select("platform")
    .eq("id", user!.id)
    .single();

  return (
    <div className="pb-6">
      <h1 className="mb-1 text-2xl font-extrabold">Write a script</h1>
      <p className="mb-5 text-sm text-muted">
        Built to be posted — a scroll-stopping hook, a comment trigger, and hashtags.
      </p>
      <ScriptForm
        defaultPlatform={profile?.platform || "TikTok"}
        prefillTopic={searchParams.topic || ""}
        prefillFormat={searchParams.format || "hot take"}
      />
    </div>
  );
}
