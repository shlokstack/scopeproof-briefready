import ReviewTool from "@/components/Review";

export default function Page() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <header className="mb-6">
        <h1 className="text-3xl font-bold">BriefReady</h1>
        <p className="mt-1 text-slate-700">
          Paste a client&apos;s request. See what is confirmed, what is unclear and what nobody has decided, then copy a
          brief and the questions to send back.
        </p>
      </header>
      <ReviewTool />
      <footer className="mt-10 text-sm text-slate-600">
        <p>
          By ScopeProof. No account needed. Your request and review are saved only in this browser, and nothing is sent to
          an AI unless you choose that option. The brief is a draft, not a contract or legal advice. English only for now.
        </p>
      </footer>
    </main>
  );
}
