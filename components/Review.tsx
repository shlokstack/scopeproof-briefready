"use client";

import { useEffect, useMemo, useState } from "react";
import { MAX_LENGTH, reviewRequest } from "@/lib/analyze";
import { PROJECT_TYPES } from "@/lib/checklist";
import { merge } from "@/lib/evidence";
import { brief, checklist, clientMessage, hideContacts, readiness } from "@/lib/output";
import { SAMPLES } from "@/lib/samples";
import type { Point, ProjectType, Status } from "@/lib/types";

const STORE = "briefready-v1";

const LABEL: Record<Status, { name: string; icon: string; badge: string; mark: string; hint: string }> = {
  confirmed: {
    name: "Confirmed",
    icon: "✓",
    badge: "bg-emerald-100 text-emerald-900",
    mark: "bg-emerald-100",
    hint: "Stated in the client's words",
  },
  unclear: {
    name: "Unclear",
    icon: "?",
    badge: "bg-amber-100 text-amber-900",
    mark: "bg-amber-200",
    hint: "Mentioned, but not decided",
  },
  missing: {
    name: "Missing",
    icon: "!",
    badge: "bg-rose-100 text-rose-900",
    mark: "",
    hint: "The request does not say",
  },
};

const button =
  "rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium hover:bg-slate-100 disabled:opacity-50";
const primary =
  "rounded-md bg-indigo-700 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-800 disabled:opacity-50";
const card = "rounded-xl border border-slate-200 bg-white p-4 shadow-sm";

type Review = { source: string; type: ProjectType; points: Point[]; briefText: string | null };

export default function ReviewTool() {
  const [text, setText] = useState("");
  const [type, setType] = useState<ProjectType>("website");
  const [review, setReview] = useState<Review | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [aiAvailable, setAiAvailable] = useState(false);
  const [useAi, setUseAi] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [loaded, setLoaded] = useState(false);

  // Restore the last review from this browser.
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORE) ?? "null");
      if (saved && typeof saved.text === "string") {
        setText(saved.text);
        setType(saved.type);
        setReview(saved.review);
      }
    } catch {
      /* A broken or blocked store only means starting empty. */
    }
    setLoaded(true);
    fetch("/api/analyze")
      .then((r) => r.json())
      .then((d) => setAiAvailable(Boolean(d.ai)))
      .catch(() => setAiAvailable(false));
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(STORE, JSON.stringify({ text, type, review }));
    } catch {
      /* Saving is a convenience; the review still works without it. */
    }
  }, [loaded, text, type, review]);

  async function run(source: string, kind: ProjectType) {
    if (!source.trim()) return;
    if (review?.points.some((p) => p.edited) || review?.briefText != null) {
      if (!window.confirm("Reviewing again replaces your edits. Continue?")) return;
    }
    const rules = reviewRequest(source, kind);
    setSelected(null);
    setNotice("");
    setReview({ source, type: kind, points: rules, briefText: null });
    if (!useAi || !aiAvailable) return;

    setBusy(true);
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: source, type: kind }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      const result = merge(source, rules, data.points, kind);
      setReview({ source, type: kind, points: result.points, briefText: null });
      setNotice(
        `AI added ${result.added} point(s). ${result.rejected} suggestion(s) were thrown away because the quoted words are not in your request.`,
      );
    } catch (error) {
      setNotice(
        `${error instanceof Error && error.message ? error.message : "The AI could not be reached."} Showing the rule-based review only.`,
      );
    } finally {
      setBusy(false);
    }
  }

  function updatePoints(change: (points: Point[]) => Point[]) {
    setReview((r) => (r ? { ...r, points: change(r.points) } : r));
  }
  const edit = (id: string, patch: Partial<Point>) =>
    updatePoints((all) => all.map((p) => (p.id === id ? { ...p, ...patch, edited: true, source: "user" } : p)));
  const remove = (id: string) => updatePoints((all) => all.filter((p) => p.id !== id));

  function clearAll() {
    if (!window.confirm("Delete the request and the review from this browser?")) return;
    setText("");
    setReview(null);
    setNotice("");
  }

  const stale = review !== null && (review.source !== text || review.type !== type);

  return (
    <div className="space-y-6">
      <section className={card} aria-labelledby="paste-heading">
        <h2 id="paste-heading" className="text-lg font-semibold">
          1. Paste the client&apos;s request
        </h2>
        <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
          <span className="text-slate-600">Try an example:</span>
          {SAMPLES.map((s) => (
            <button
              key={s.name}
              className={button}
              disabled={busy}
              onClick={() => {
                setText(s.text);
                setType(s.type);
                run(s.text, s.type);
              }}
            >
              {s.name}
            </button>
          ))}
        </div>
        <label htmlFor="request" className="sr-only">
          Project request
        </label>
        <textarea
          id="request"
          className="mt-3 min-h-32 w-full rounded-md border border-slate-300 p-3"
          maxLength={MAX_LENGTH}
          placeholder="Hi, we need a modern website for our bakery quickly…"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <fieldset className="flex flex-wrap items-center gap-3 text-sm">
            <legend className="sr-only">Type of project</legend>
            {PROJECT_TYPES.map((t) => (
              <label key={t.value} className="flex items-center gap-1">
                <input type="radio" name="type" checked={type === t.value} onChange={() => setType(t.value)} />
                {t.label}
              </label>
            ))}
          </fieldset>
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs text-slate-500">
              {text.length}/{MAX_LENGTH}
            </span>
            {hideContacts(text) !== text && (
              <button className={button} onClick={() => setText(hideContacts(text))}>
                Hide emails and phone numbers
              </button>
            )}
            {(text || review) && (
              <button className={button} onClick={clearAll}>
                Clear
              </button>
            )}
            <button className={primary} disabled={!text.trim() || busy} onClick={() => run(text, type)}>
              {busy ? "Reviewing…" : "Review request"}
            </button>
          </div>
        </div>
        {aiAvailable && (
          <label className="mt-3 flex items-start gap-2 text-sm text-slate-700">
            <input type="checkbox" className="mt-1" checked={useAi} onChange={(e) => setUseAi(e.target.checked)} />
            <span>
              Also ask AI for points the rules may miss. This sends the request text to Anthropic. Every AI point is
              checked against your text before it is shown.
            </span>
          </label>
        )}
      </section>

      <p role="status" className="text-sm text-slate-700">
        {notice}
        {stale && " The request or project type has changed. Press “Review request” to update the review."}
      </p>

      {review && (
        <Results
          review={review}
          selected={selected}
          onSelect={setSelected}
          onEdit={edit}
          onRemove={remove}
          onBrief={(briefText) => setReview({ ...review, briefText })}
        />
      )}
    </div>
  );
}

function Results({
  review,
  selected,
  onSelect,
  onEdit,
  onRemove,
  onBrief,
}: {
  review: Review;
  selected: string | null;
  onSelect: (id: string | null) => void;
  onEdit: (id: string, patch: Partial<Point>) => void;
  onRemove: (id: string) => void;
  onBrief: (text: string | null) => void;
}) {
  const { source, type, points } = review;
  const ready = readiness(points, type);
  const generated = brief(points, type);
  const briefText = review.briefText ?? generated;
  const list = checklist(points);
  const message = clientMessage(points, type);

  return (
    <>
      <section className={`${card} ${ready.ready ? "border-emerald-400" : "border-amber-400"}`}>
        <h2 className="text-lg font-semibold">
          {ready.ready ? "✓ Ready to start" : `Not ready to start: ${ready.open.length} of ${ready.total} blockers open`}
        </h2>
        {!ready.ready && (
          <p className="mt-1 text-sm text-slate-700">
            Settle these before you begin: {ready.open.map((s) => s.label).join(", ")}.
          </p>
        )}
      </section>

      <div className="grid items-start gap-6 lg:grid-cols-[2fr_3fr]">
        <section className={`${card} lg:sticky lg:top-4`} aria-labelledby="original-heading">
          <h2 id="original-heading" className="text-lg font-semibold">
            Original request
          </h2>
          <p className="text-xs text-slate-500">Choose a point to see the words it came from.</p>
          <p className="mt-3 whitespace-pre-wrap leading-8">
            <Highlighted source={source} points={points} selected={selected} onSelect={onSelect} />
          </p>
        </section>

        <section className="space-y-4" aria-label="Review">
          {(["confirmed", "unclear", "missing"] as Status[]).map((status) => {
            const group = points.filter((p) => p.status === status);
            return (
              <div key={status} className={card}>
                <h2 className="flex flex-wrap items-center gap-2 text-lg font-semibold">
                  <span className={`rounded px-2 py-0.5 text-sm ${LABEL[status].badge}`}>
                    {LABEL[status].icon} {LABEL[status].name}
                  </span>
                  <span className="text-sm font-normal text-slate-600">
                    {group.length} · {LABEL[status].hint}
                  </span>
                </h2>
                <ul className="mt-2 divide-y divide-slate-100">
                  {group.map((p) => (
                    <Item
                      key={p.id}
                      point={p}
                      selected={selected === p.id}
                      onSelect={onSelect}
                      onEdit={onEdit}
                      onRemove={onRemove}
                    />
                  ))}
                  {!group.length && <li className="py-2 text-sm text-slate-500">Nothing here.</li>}
                </ul>
              </div>
            );
          })}
        </section>
      </div>

      <section className={card} aria-labelledby="brief-heading">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="brief-heading" className="text-lg font-semibold">
            2. Draft brief (you can type in it)
          </h2>
          <div className="flex gap-2">
            {review.briefText != null && (
              <button className={button} onClick={() => onBrief(null)}>
                Rebuild from points
              </button>
            )}
            <Copy text={`${briefText}\n\nDELIVERABLES CHECKLIST\n${list}`} label="Copy brief and checklist" />
          </div>
        </div>
        {review.briefText != null && review.briefText !== generated && (
          <p className="mt-1 text-sm text-amber-800">
            You have edited this text, so later changes to the points do not appear here until you rebuild.
          </p>
        )}
        <label htmlFor="brief" className="sr-only">
          Draft brief
        </label>
        <textarea
          id="brief"
          className="mt-2 min-h-96 w-full rounded-md border border-slate-300 p-3 font-mono text-sm"
          value={briefText}
          onChange={(e) => onBrief(e.target.value)}
        />
      </section>

      <div className="grid items-start gap-6 md:grid-cols-2">
        <section className={card}>
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-semibold">3. Deliverables checklist</h2>
            <Copy text={list} label="Copy checklist" />
          </div>
          <pre className="mt-2 whitespace-pre-wrap font-sans text-sm leading-7">{list}</pre>
        </section>
        <section className={card}>
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-semibold">4. Questions for the client</h2>
            <Copy text={message} label="Copy questions" />
          </div>
          <pre className="mt-2 whitespace-pre-wrap font-sans text-sm leading-7">{message}</pre>
        </section>
      </div>
    </>
  );
}

function Highlighted({
  source,
  points,
  selected,
  onSelect,
}: {
  source: string;
  points: Point[];
  selected: string | null;
  onSelect: (id: string) => void;
}) {
  const segments = useMemo(() => {
    const spanned = points.filter((p) => p.span);
    const cuts = [...new Set([0, source.length, ...spanned.flatMap((p) => [p.span!.start, p.span!.end])])].sort(
      (a, b) => a - b,
    );
    return cuts.slice(0, -1).map((start, i) => {
      const end = cuts[i + 1];
      // The shortest quote covering these words is the most specific one.
      const covering = spanned
        .filter((p) => p.span!.start <= start && p.span!.end >= end)
        .sort((a, b) => a.span!.end - a.span!.start - (b.span!.end - b.span!.start));
      return { start, text: source.slice(start, end), covering };
    });
  }, [source, points]);

  return segments.map(({ start, text, covering }) => {
    const top = covering[0];
    if (!top) return <span key={start}>{text}</span>;
    const active = covering.some((p) => p.id === selected);
    return (
      <mark
        key={start}
        className={`cursor-pointer rounded px-0.5 ${active ? "bg-indigo-200 ring-2 ring-indigo-600" : LABEL[top.status].mark}`}
        onClick={() => onSelect(top.id)}
      >
        {text}
      </mark>
    );
  });
}

function Item({
  point: p,
  selected,
  onSelect,
  onEdit,
  onRemove,
}: {
  point: Point;
  selected: boolean;
  onSelect: (id: string | null) => void;
  onEdit: (id: string, patch: Partial<Point>) => void;
  onRemove: (id: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [status, setStatus] = useState<Status>(p.status);

  function open() {
    setDraft(p.status === "missing" ? "" : p.text);
    setStatus(p.status === "missing" ? "confirmed" : p.status);
    setEditing(true);
  }

  function save() {
    const value = draft.trim();
    if (!value) return;
    const text = p.status === "missing" ? `${p.text}: ${value}` : value;
    onEdit(p.id, {
      text,
      status,
      reason: status === "confirmed" ? undefined : p.reason,
      question: status === "confirmed" ? undefined : (p.question ?? `Can you confirm this: ${text}?`),
    });
    setEditing(false);
  }

  return (
    <li className={`py-2 ${selected ? "rounded-md bg-indigo-50 px-2" : ""}`}>
      <button
        className="block w-full text-left"
        aria-pressed={selected}
        onClick={() => onSelect(selected ? null : p.id)}
      >
        <span className="font-medium">{p.text}</span>
        {p.edited && <span className="ml-2 rounded bg-indigo-100 px-1.5 text-xs text-indigo-900">Edited by you</span>}
        {p.source === "ai" && <span className="ml-2 rounded bg-slate-200 px-1.5 text-xs">Found by AI</span>}
        {p.quote && <span className="block text-sm text-slate-600">Client wrote: “{p.quote}”</span>}
        {p.reason && p.status === "unclear" && <span className="block text-sm text-amber-800">{p.reason}</span>}
        {p.question && <span className="block text-sm text-slate-600">Ask: {p.question}</span>}
      </button>
      {editing ? (
        <form
          className="mt-2 flex flex-wrap gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            save();
          }}
        >
          <input
            autoFocus
            aria-label={p.status === "missing" ? `Answer for ${p.text}` : "Point text"}
            className="min-w-48 flex-1 rounded-md border border-slate-300 px-2 py-1 text-sm"
            placeholder="Type the client's answer"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
          />
          <select
            aria-label="Label"
            className="rounded-md border border-slate-300 px-2 text-sm"
            value={status}
            onChange={(e) => setStatus(e.target.value as Status)}
          >
            <option value="confirmed">Confirmed</option>
            <option value="unclear">Unclear</option>
          </select>
          <button type="submit" className={button}>
            Save
          </button>
          <button type="button" className={button} onClick={() => setEditing(false)}>
            Cancel
          </button>
        </form>
      ) : (
        <div className="mt-1 flex gap-3 text-sm text-indigo-800">
          <button className="hover:underline" onClick={open}>
            {p.status === "missing" ? "Add answer" : "Edit"}
          </button>
          <button className="hover:underline" onClick={() => onRemove(p.id)}>
            Remove
          </button>
        </div>
      )}
    </li>
  );
}

function Copy({ text, label }: { text: string; label: string }) {
  const [state, setState] = useState("");
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setState("Copied");
    } catch {
      setState("Copy blocked. Select the text instead.");
    }
    setTimeout(() => setState(""), 2500);
  }
  return (
    <button className={button} onClick={copy}>
      <span aria-live="polite">{state || label}</span>
    </button>
  );
}
