"use client";

import { useEffect, useMemo, useState } from "react";
import { MAX_LENGTH, reviewRequest } from "@/lib/analyze";
import { PROJECT_TYPES } from "@/lib/checklist";
import { merge } from "@/lib/evidence";
import { brief, checklist, clientMessage, hideContacts, readiness } from "@/lib/output";
import { SAMPLES } from "@/lib/samples";
import type { Point, ProjectType, Status } from "@/lib/types";
import { HoldButton, LiquidHeart, Magnetic, Menu, Pills, SearchExpand, Skeleton, TiltCard, Toggle } from "./ui";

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

const button = "btn";
const primary =
  "progress rounded-xl bg-indigo-700 px-6 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-700/25 transition-colors hover:bg-indigo-800 disabled:opacity-40 disabled:shadow-none";
const card = "card";

type Review = { source: string; type: ProjectType; points: Point[]; briefText: string | null };

export default function ReviewTool() {
  const [text, setText] = useState("");
  const [type, setType] = useState<ProjectType>("website");
  const [review, setReview] = useState<Review | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [aiAvailable, setAiAvailable] = useState(false);
  const [useAi, setUseAi] = useState(false);
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState(false);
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
    setBusy(true);
    setPending(true);
    // A short beat so the change from the old review to the new one can be seen.
    await new Promise((done) => setTimeout(done, 450));
    setReview({ source, type: kind, points: rules, briefText: null });
    setPending(false);
    if (!useAi || !aiAvailable) {
      setBusy(false);
      return;
    }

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
    setText("");
    setReview(null);
    setNotice("");
  }

  const stale = review !== null && (review.source !== text || review.type !== type);

  return (
    <div className="space-y-6">
      <section className={card} aria-labelledby="paste-heading">
        <h2 id="paste-heading" className="flex items-center gap-3 text-lg font-semibold">
          <span className="step">1</span> Paste the client&apos;s request
        </h2>
        <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
          <span className="text-stone-500">Try an example:</span>
          {SAMPLES.map((s) => (
            <button
              key={s.name}
              className="chip"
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
          className="field mt-3 min-h-36 w-full p-4 text-base leading-relaxed"
          maxLength={MAX_LENGTH}
          placeholder="Hi, we need a modern website for our bakery quickly…"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <Pills name="type" legend="Type of project" value={type} options={PROJECT_TYPES} onChange={setType} />
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs text-stone-500">
              {text.length}/{MAX_LENGTH}
            </span>
            {hideContacts(text) !== text && (
              <button className={button} onClick={() => setText(hideContacts(text))}>
                Hide emails and phone numbers
              </button>
            )}
            {(text || review) && (
              <HoldButton className="btn" onConfirm={clearAll}>
                Hold to clear
              </HoldButton>
            )}
            <Magnetic>
              <button className={primary} aria-busy={busy} disabled={!text.trim() || busy} onClick={() => run(text, type)}>
                {busy ? "Reviewing…" : "Review request"}
              </button>
            </Magnetic>
          </div>
        </div>
        {aiAvailable && (
          <div className="mt-3">
            <Toggle
              on={useAi}
              onChange={setUseAi}
              label="Also ask AI for points the rules may miss. This sends the request text to Anthropic. Every AI point is checked against your text before it is shown."
            />
          </div>
        )}
      </section>

      <p role="status" className="text-sm text-stone-700">
        {notice}
        {stale && " The request or project type has changed. Press “Review request” to update the review."}
      </p>

      {!review && !pending && (
        <ul className="grid gap-3 sm:grid-cols-3">
          {(["confirmed", "unclear", "missing"] as Status[]).map((status) => (
            <li key={status} className="card">
              <span className={`rounded-full px-2.5 py-1 text-sm font-semibold ${LABEL[status].badge}`}>
                {LABEL[status].icon} {LABEL[status].name}
              </span>
              <p className="mt-3 text-sm text-stone-600">{LABEL[status].hint}.</p>
            </li>
          ))}
        </ul>
      )}
      {pending && <Skeleton />}
      {review && !pending && (
        <Results
          review={review}
          selected={selected}
          onSelect={setSelected}
          onEdit={edit}
          onRemove={remove}
          onBrief={(briefText) => setReview({ ...review, briefText })}
          onPin={(id) => updatePoints((all) => all.map((p) => (p.id === id ? { ...p, pinned: !p.pinned } : p)))}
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
  onPin,
}: {
  review: Review;
  selected: string | null;
  onSelect: (id: string | null) => void;
  onEdit: (id: string, patch: Partial<Point>) => void;
  onRemove: (id: string) => void;
  onBrief: (text: string | null) => void;
  onPin: (id: string) => void;
}) {
  const { source, type, points } = review;
  const ready = readiness(points, type);
  const generated = brief(points, type);
  const briefText = review.briefText ?? generated;
  const list = checklist(points);
  const message = clientMessage(points, type);
  const [query, setQuery] = useState("");
  const [only, setOnly] = useState<Status | null>(null);
  const [marks, setMarks] = useState(true);
  const everything = `${briefText}\n\nDELIVERABLES CHECKLIST\n${list}`;
  const needle = query.trim().toLowerCase();
  const matches = (p: Point) => [p.text, p.quote, p.question ?? ""].some((s) => s.toLowerCase().includes(needle));
  const copy = (value: string) => () => void navigator.clipboard.writeText(value).catch(() => window.alert("Copy was blocked."));
  function download() {
    const url = URL.createObjectURL(new Blob([`${everything}\n\n${message}\n`], { type: "text/plain" }));
    Object.assign(document.createElement("a"), { href: url, download: "brief.txt" }).click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="handoff space-y-6">
      <section className={card}>
        <h2 className="display text-2xl">
          {ready.ready ? "✓ Ready to start" : `Not ready to start: ${ready.open.length} of ${ready.total} blockers open`}
        </h2>
        <div className="meter mt-3" role="img" aria-label={`${ready.total - ready.open.length} of ${ready.total} blockers settled`}>
          <span
            className={ready.ready ? "bg-emerald-500" : "bg-amber-400"}
            style={{ width: `${Math.max(4, (100 * (ready.total - ready.open.length)) / ready.total)}%` }}
          />
        </div>
        {!ready.ready && (
          <>
            <p className="mt-3 text-sm text-stone-500">Settle these before you begin</p>
            <ul className="mt-2 flex flex-wrap gap-2">
              {ready.open.map((s) => (
                <li key={s.topic} className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-sm text-amber-900">
                  {s.label}
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      <div className="grid grid-cols-3 gap-3">
        {(["confirmed", "unclear", "missing"] as Status[]).map((status) => (
          <TiltCard
            key={status}
            className={`rounded-2xl p-4 text-center ${LABEL[status].badge}`}
            pressed={only === status}
            onClick={() => setOnly(only === status ? null : status)}
          >
            <span className="display block text-3xl">{points.filter((p) => p.status === status).length}</span>
            <span className="block whitespace-nowrap text-xs sm:text-sm">
              {LABEL[status].icon} {LABEL[status].name}
            </span>
          </TiltCard>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-stone-600">
          {only ? `Showing ${LABEL[only].name} only. Press the card again to show all.` : "Press a card to show only that group."}
        </p>
        <SearchExpand value={query} onChange={setQuery} />
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[2fr_3fr]">
        <section className={`${card} lg:sticky lg:top-4`} aria-labelledby="original-heading">
          <h2 id="original-heading" className="text-lg font-semibold">
            Original request
          </h2>
          <p className="mb-2 text-xs text-stone-500">Choose a point to see the words it came from.</p>
          <Toggle on={marks} onChange={setMarks} label="Show highlights" />
          <p className="mt-4 whitespace-pre-wrap font-serif text-lg leading-9">
            <Highlighted source={source} points={marks ? points : []} selected={selected} onSelect={onSelect} />
          </p>
        </section>

        <section className="space-y-4" aria-label="Review">
          {(["confirmed", "unclear", "missing"] as Status[]).filter((status) => !only || only === status).map((status) => {
            const group = points.filter((p) => p.status === status && matches(p));
            return (
              <div key={status} className={card}>
                <h2 className="flex flex-wrap items-center gap-2">
                  <span className={`rounded-full px-3 py-1 text-sm font-semibold ${LABEL[status].badge}`}>
                    {LABEL[status].icon} {LABEL[status].name}
                  </span>
                  <span className="text-sm text-stone-500">
                    {group.length} · {LABEL[status].hint}
                  </span>
                </h2>
                <ul className="mt-2 divide-y divide-stone-100">
                  {group.map((p) => (
                    <Item
                      key={p.id}
                      point={p}
                      selected={selected === p.id}
                      onSelect={onSelect}
                      onEdit={onEdit}
                      onRemove={onRemove}
                      onPin={onPin}
                    />
                  ))}
                  {!group.length && <li className="py-2 text-sm text-stone-500">{needle ? "No match." : "Nothing here."}</li>}
                </ul>
              </div>
            );
          })}
        </section>
      </div>

      <section className={card} aria-labelledby="brief-heading">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="brief-heading" className="flex items-center gap-3 text-lg font-semibold">
            <span className="step">2</span> Draft brief <span className="text-sm font-normal text-stone-500">type to edit</span>
          </h2>
          <div className="flex gap-2">
            {review.briefText != null && (
              <button className={button} onClick={() => onBrief(null)}>
                Rebuild from points
              </button>
            )}
            <Copy text={everything} label="Copy brief and checklist" />
            <Menu
              label="Export"
              items={[
                { label: "Copy brief only", run: copy(briefText) },
                { label: "Copy everything", run: copy(`${everything}\n\n${message}`) },
                { label: "Download as text", run: download },
              ]}
            />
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
          className="field mt-4 min-h-[28rem] w-full p-5 text-sm leading-7"
          value={briefText}
          onChange={(e) => onBrief(e.target.value)}
        />
      </section>

      <div className="grid items-start gap-6 md:grid-cols-2">
        <section className={card}>
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-3 text-lg font-semibold"><span className="step">3</span> Deliverables</h2>
            <Copy text={list} label="Copy checklist" />
          </div>
          <pre className="mt-4 whitespace-pre-wrap font-sans text-sm leading-7 text-stone-700">{list}</pre>
        </section>
        <section className={card}>
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-3 text-lg font-semibold"><span className="step">4</span> Ask the client</h2>
            <Copy text={message} label="Copy questions" />
          </div>
          <pre className="mt-4 whitespace-pre-wrap font-sans text-sm leading-7 text-stone-700">{message}</pre>
        </section>
      </div>
    </div>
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
  onPin,
}: {
  point: Point;
  selected: boolean;
  onSelect: (id: string | null) => void;
  onEdit: (id: string, patch: Partial<Point>) => void;
  onRemove: (id: string) => void;
  onPin: (id: string) => void;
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
    <li className={`-mx-2 rounded-xl px-2 py-3 transition-colors ${selected ? "bg-indigo-50" : "hover:bg-stone-50"}`}>
      <div className="flex items-start gap-2">
      <button
        className="block min-w-0 flex-1 text-left"
        aria-pressed={selected}
        onClick={() => onSelect(selected ? null : p.id)}
      >
        <span className="font-semibold text-stone-900">{p.text}</span>
        {p.edited && <span className="ml-2 rounded bg-indigo-100 px-1.5 text-xs text-indigo-900">Edited by you</span>}
        {p.source === "ai" && <span className="ml-2 rounded bg-stone-200 px-1.5 text-xs">Found by AI</span>}
        {p.quote && <span className="block text-sm text-stone-600">Client wrote: “{p.quote}”</span>}
        {p.reason && p.status === "unclear" && <span className="block text-sm text-amber-800">{p.reason}</span>}
        {p.question && <span className="block text-sm text-stone-600">Ask: {p.question}</span>}
      </button>
      {p.question && (
        <LiquidHeart
          on={Boolean(p.pinned)}
          onToggle={() => onPin(p.id)}
          label={p.pinned ? "Stop asking this first" : "Ask this first"}
        />
      )}
      </div>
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
            className="min-w-48 flex-1 rounded-md border border-stone-300 px-2 py-1 text-sm"
            placeholder="Type the client's answer"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
          />
          <select
            aria-label="Label"
            className="rounded-md border border-stone-300 px-2 text-sm"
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
        <div className="mt-2 flex flex-wrap items-center gap-3 text-sm font-medium text-indigo-700">
          <button className="hover:underline" onClick={open}>
            {p.status === "missing" ? "Add answer" : "Edit"}
          </button>
          <HoldButton className="rounded px-1" onConfirm={() => onRemove(p.id)}>
            Hold to remove
          </HoldButton>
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
