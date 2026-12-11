import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import Nav from "@/components/Nav";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  // If they haven't finished the questionnaire, send them there first.
  const { data: profile } = await supabase
    .from("profiles")
    .select("interests")
    .eq("id", user.id)
    .single();
  if (!profile || !profile.interests) redirect("/onboarding");

  return (
    <div className="mx-auto min-h-screen max-w-md pb-24">
      <Nav />
      <div className="px-5 pt-4">{children}</div>
    </div>
  );
}
