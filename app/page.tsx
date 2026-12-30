import ReviewTool from "@/components/Review";

export default function Page() {
  return (
    <>
      <header className="border-b border-stone-200/80 bg-white/70 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <p className="flex items-center gap-2 font-semibold tracking-tight">
            <span aria-hidden className="grid size-8 place-items-center rounded-lg bg-indigo-700 text-sm font-bold text-white">
              ✓
            </span>
            BriefReady
          </p>
          <p className="text-xs text-stone-500">No sign-up · Stays in your browser</p>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-10">
        <div className="py-10 sm:py-14">
          <h1 className="display max-w-3xl text-4xl leading-tight sm:text-5xl">
            Find out what the client <span className="marker">didn&apos;t say</span> before you start.
          </h1>
          <p className="mt-4 max-w-2xl text-lg leading-relaxed text-stone-600">
            Paste their request. See what is confirmed, what is unclear and what nobody has decided, then copy a brief and
            the questions to send back.
          </p>
        </div>
        <ReviewTool />
      </main>

      <footer className="border-t border-stone-200 bg-white/60">
        <p className="mx-auto max-w-6xl px-4 py-6 text-sm leading-relaxed text-stone-500">
          By ScopeProof. No account needed. Your request and review are saved only in this browser, and nothing is sent to
          an AI unless you choose that option. The brief is a draft, not a contract or legal advice. English only for now.
        </p>
      </footer>
    </>
  );
}
