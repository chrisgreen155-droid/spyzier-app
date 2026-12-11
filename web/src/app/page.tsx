import Link from "next/link";

export default function Landing() {
  return (
    <main className="mx-auto max-w-md px-5 pb-16">
      <header className="flex items-center justify-between py-5">
        <div className="text-lg font-bold">
          Nothing<span className="text-brand">→</span>Something
        </div>
        <Link href="/login" className="text-sm font-medium text-muted hover:text-ink">
          Sign in
        </Link>
      </header>

      <section className="pt-8">
        <h1 className="text-3xl font-extrabold leading-tight">
          Go from <span className="text-muted">zero followers</span> to a channel that grows.
        </h1>
        <p className="mt-4 text-muted">
          Stuck for ideas? Nervous to post? We hand you a scroll-stopping script, the hottest
          topics to jump on, and a simple daily plan — so you just show up and post.
        </p>
        <div className="mt-6 flex flex-col gap-3">
          <Link href="/login" className="btn-primary w-full">
            Start free →
          </Link>
          <Link href="/pricing" className="btn-ghost w-full">
            See plans
          </Link>
        </div>
        <p className="mt-3 text-center text-xs text-muted">
          Free plan includes 8 scripts a month. No card needed.
        </p>
      </section>

      <section className="mt-12 space-y-3">
        {[
          ["🎯", "Scripts built to be posted", "Hook, body, a comment-trigger that makes people reply, title, and hashtags — matched to your voice and platform."],
          ["🔥", "Hot topics & debates", "Jump on what's trending while it's fresh. Remix a take and post your side to join the conversation."],
          ["📅", "A daily game plan", "One topic, the best time to post, a simple checklist, and a streak counter to keep you going."],
          ["🤝", "Honest coaching", "Real tactics, no snake oil. We tell you what actually grows a channel — and what's just hype."],
        ].map(([emoji, title, desc]) => (
          <div key={title} className="card">
            <div className="text-2xl">{emoji}</div>
            <h3 className="mt-2 font-bold">{title}</h3>
            <p className="mt-1 text-sm text-muted">{desc}</p>
          </div>
        ))}
      </section>

      <section className="mt-12 card bg-gradient-to-br from-brand/10 to-brand2/10">
        <h3 className="font-bold">The honest part</h3>
        <p className="mt-2 text-sm text-muted">
          Growth takes 3–6 months of showing up, not one viral night. Our job is to make showing up
          easy and to keep you consistent through the slow start — that's what actually works.
        </p>
      </section>

      <div className="mt-10">
        <Link href="/login" className="btn-primary w-full">
          Create my first script →
        </Link>
      </div>
    </main>
  );
}
