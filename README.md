# BriefReady (team ScopeProof)

Paste a client's vague project request. BriefReady separates what is **Confirmed**, **Unclear** and **Missing**, quotes the client's own words, and builds an editable brief, a deliverables checklist and the questions to send back.

No sign-in is needed, and the app works without any API key.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # checks the review engine and the quote verification
npm run build
```

Optional: set `ANTHROPIC_API_KEY` (see `.env.example`) to offer an opt-in AI pass.

## Completed features

- Paste box with three examples and four project types (website, app, design, other)
- Extraction of deliverables, features, exclusions, deadline, budget, size, platform and responsibilities
- Confirmed, Unclear and Missing labels, with the client's words quoted for the first two
- Flags on vague words ("modern", "ASAP") and hedges ("around", "maybe")
- Original request beside the review, with highlighting from each point to its words
- Edit, answer or remove any point; your changes are marked "Edited by you"
- Editable draft brief that uses confirmed points only and writes "To be confirmed" elsewhere
- Deliverables checklist and prioritised client questions, each with a copy button
- First version of the Start-Readiness Gate (open blockers listed)
- Hide emails and phone numbers, hold-to-clear, saved in the browser only
- Filter by label, search points, pin a question to ask it first, export menu with text download
- Motion that shows what changed, switched off for people who prefer reduced motion

## Architecture

```
request text
  -> lib/analyze.ts    sentences and clauses, rules, per-project checklist
  -> lib/evidence.ts   (only with AI) verifies every AI proposal against the text
  -> lib/output.ts     brief, checklist, questions, readiness: plain code
  -> components/Review.tsx   review, highlight, edit, copy
app/api/analyze/route.ts     optional Claude Haiku 5.5 call; stores and logs nothing
```

Main decisions:

- **Rules run first, in the browser.** The product works with no key, no cost and no data leaving the device, and gives the same answer every time.
- **The AI can only propose.** A proposal is dropped if its quote is not in the request. It is marked Unclear if it adds a number or name, sits in a negated or hedged clause, or depends on a vague word. It can add points but cannot override a rule's flag.
- **The brief is assembled by code**, so no model can write an assumption into it.
- **Missing items come from fixed checklists** (`lib/checklist.ts`), not from a model.

## Services and libraries

Next.js, React, TypeScript, Tailwind CSS, Zod, Vitest, and (optional) the Anthropic TypeScript SDK with Claude Haiku 5.5. No database, datasets, templates or integrations. The word lists and checklists were written for this project.

## Known limits

- English only.
- Rules match common phrasings; unusual wording can be missed or mislabelled. Check the highlighted words.
- Finding a quote shows the words are there, not that they were understood.
- The AI pass has not yet been run against the live API.
- No structured user testing yet.

## Contribution and AI disclosure

Solo entry by Shlok Shah, responsible for the product, its direction and this submission. An AI coding assistant (Claude Code) was used to write the code, tests and documentation during the Round 2 build window.
