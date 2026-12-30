# BriefReady

**Find out what the client didn't say before you start.**

Paste a vague project request. BriefReady separates what is **confirmed**, **unclear** and **missing**, quotes the client's own words, and turns it into an editable brief, a deliverables checklist and the questions to send back.

**[Open the live app](https://scopeproof-briefready.vercel.app)** · no sign-up, no API key

Built by team **ScopeProof** for the CodeOfDuty Hackathon.

## Try it in one minute

1. Press **Bakery website**, **Gym app** or **Event poster**.
2. Choose any point to see the words it came from, highlighted.
3. Press **Add answer** on a missing point and watch the brief and open blockers change.
4. Tap a heart to ask that question first.
5. Copy the brief, or use **Export** to download it.

## The problem

"Build a modern website quickly" says nothing about pages, features, content or what "quickly" means. Guessing those details leaves the client and the builder expecting different results.

| Label | Meaning | Example |
|---|---|---|
| **Confirmed** | Stated in the client's words | "website for our bakery" |
| **Unclear** | Mentioned but not decided | "modern", "quickly", "around Rs 25,000" |
| **Missing** | The request does not say | Who provides the text and photos? |

## Features

- Extracts deliverables, features, exclusions, deadline, budget, size, platform and responsibilities
- Flags vague words and hedged statements
- Does not confirm clashing deadlines, budgets or features
- Shows the original request beside the review, with highlighting
- Lets you edit, answer or remove any point, and marks your changes
- Builds the brief from confirmed points only, writing "To be confirmed" elsewhere
- Lists open blockers before work starts
- Filters by label, searches points and puts pinned questions first
- Copies or downloads the brief, checklist and questions
- Hides emails and phone numbers on request
- Works on phones and respects the reduced-motion setting

## How it works

```text
Client request
      |
      v
Rule engine  ------------------------>  Labelled points
      :                                        ^      |
      : (optional)                             |      v
      +..> Claude Haiku 5.5 --> Evidence Lock -+    Brief, checklist, questions
```

| File | Role |
|---|---|
| `lib/analyze.ts` | Splits the request into clauses, applies the rules and finds gaps |
| `lib/evidence.ts` | Checks every AI proposal against the request |
| `lib/output.ts` | Assembles the brief, checklist and questions |
| `lib/checklist.ts` | Decisions each project type needs |
| `components/` | Review screen and interactions |
| `app/api/analyze/route.ts` | Optional AI route |

**Design decisions**

- **Rules run first, in the browser.** No key or cost is needed, and results are repeatable.
- **The AI can only propose.** A point is dropped if its quote is not in the request, and marked unclear if it adds a number or name, or sits in a hedged or negated clause.
- **Code writes the brief**, not a model.

## Run locally

```bash
npm install
npm run dev     # http://localhost:3000
npm test        # 24 tests
npm run build
```

The AI option is off unless `ANTHROPIC_API_KEY` is set (see `.env.example`). It is not enabled on the live app.

## Built with

Next.js, React, TypeScript, Tailwind CSS, Zod, Vitest, the Anthropic TypeScript SDK (optional) and Vercel. No database, external datasets, templates or integrations.

## Privacy

The request and review are saved only in your browser. Text leaves the device only if the AI option is available and you switch it on; the server does not store or log it.

## Known limits

- English only.
- Unusual wording can be missed or mislabelled, so check the highlighted words.
- Finding a quote shows the words are there, not that they were understood.
- The AI option has not been run against the live API.
- No structured user testing yet.

## Next

1. **Reply Round-Trip:** paste the client's reply and open points update.
2. **Full Start-Readiness Gate:** separate must-answer questions from those that can wait.
3. **Stronger Evidence Lock:** detect subtler contradictions and report accuracy on 30 sample requests.

## Contribution and AI disclosure


Solo entry by Shlok Shah, who handled the product, development, code, testing and final submission. Claude Code was used as an AI assistant to provide support and guidance throughout the Round 2 build process.

---

Thank You :)
