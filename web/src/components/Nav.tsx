"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

const TABS = [
  { href: "/today", label: "Today", icon: "📅" },
  { href: "/create", label: "Create", icon: "✍️" },
  { href: "/topics", label: "Hot", icon: "🔥" },
  { href: "/scripts", label: "Saved", icon: "📁" },
];

export default function Nav() {
  const path = usePathname();
  const router = useRouter();
  const supabase = createClient();

  async function signOut() {
    await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  }

  return (
    <>
      {/* top bar */}
      <header className="sticky top-0 z-10 flex items-center justify-between border-b border-edge bg-bg/90 px-5 py-3 backdrop-blur">
        <Link href="/today" className="text-sm font-bold">
          Nothing<span className="text-brand">→</span>Something
        </Link>
        <button onClick={signOut} className="text-xs text-muted hover:text-ink">
          Sign out
        </button>
      </header>

      {/* bottom tab bar (mobile-first) */}
      <nav className="fixed inset-x-0 bottom-0 z-10 border-t border-edge bg-card/95 backdrop-blur">
        <div className="mx-auto flex max-w-md items-center justify-around px-2 py-2">
          {TABS.map((t) => {
            const on = path.startsWith(t.href);
            return (
              <Link
                key={t.href}
                href={t.href}
                className={`flex flex-col items-center gap-0.5 rounded-lg px-4 py-1.5 text-xs ${
                  on ? "text-brand" : "text-muted"
                }`}
              >
                <span className="text-lg">{t.icon}</span>
                {t.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
