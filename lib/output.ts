/** Everything the user copies is assembled here from the reviewed points. No AI involved. */
import { CHECKLISTS } from "./checklist";
import { VAGUE_TERMS } from "./language";
import type { Point, ProjectType, Topic } from "./types";

export const TBC = "To be confirmed";

const confirmedText = (points: Point[], topics: Topic[]) =>
  points.filter((p) => p.status === "confirmed" && topics.includes(p.topic)).map((p) => p.text);

export function readiness(points: Point[], type: ProjectType) {
  const slots = CHECKLISTS[type].filter((s) => s.blocker);
  const open = slots.filter((s) => {
    const about = points.filter((p) => p.topic === s.topic);
    // Open while nothing is confirmed, or while anything about it is still unclear.
    return !about.some((p) => p.status === "confirmed") || about.some((p) => p.status === "unclear");
  });
  return { total: slots.length, open, ready: open.length === 0 };
}

/** Pinned points, then unclear points, then missing ones; blockers before the rest, in checklist order. */
export function questions(points: Point[], type: ProjectType): string[] {
  const order = CHECKLISTS[type].map((s) => s.topic);
  const rank = (p: Point) => {
    const i = order.indexOf(p.topic);
    const blocker = CHECKLISTS[type][i]?.blocker ? 0 : 100;
    return (p.pinned ? -1000 : 0) + blocker + (i === -1 ? 50 : i) + (p.status === "unclear" ? 0 : 0.5);
  };
  const open = points
    .filter((p) => p.status !== "confirmed" && p.question)
    .sort((a, b) => rank(a) - rank(b));
  // "modern", "simple" and "clean" are one question to the client, not three.
  const combined = open.map((p) => {
    const rule = p.reason === "A vague word, not a decision." && VAGUE_TERMS.find((t) => t.topic === p.topic);
    if (!rule) return p.question!;
    const words = open.filter((o) => o.topic === p.topic && o.reason === p.reason).map((o) => o.quote.toLowerCase());
    return rule.question([...new Set(words)].join('", "'));
  });
  return [...new Set(combined)];
}

export function brief(points: Point[], type: ProjectType): string {
  const section = (title: string, topics: Topic[]) => {
    const lines = confirmedText(points, topics).map((t) => `- ${t}`);
    const unsettled = points.some((p) => p.status === "unclear" && topics.includes(p.topic));
    if (!lines.length || unsettled) lines.push(`- ${TBC}`);
    return `${title}\n${lines.join("\n")}`;
  };
  const slots = CHECKLISTS[type];
  const wanted = (t: Topic) => slots.some((s) => s.topic === t) || confirmedText(points, [t]).length > 0;
  const sections: [string, Topic[]][] = [
    ["Deliverables", ["deliverable"]],
    ["Features", ["features"]],
    ["Pages or screens", ["pages"]],
    ["Goal", ["purpose"]],
    ["Audience", ["audience"]],
    ["Content and responsibilities", ["content", "responsibility"]],
    ["Look and references", ["design"]],
    ["Platform and technology", ["platform"]],
    ["Contact", ["contact"]],
    ["Sizes and formats", ["formats"]],
    ["Deadline", ["deadline"]],
    ["Budget", ["budget"]],
    ["Definition of done", ["done"]],
    ["Revisions", ["revisions"]],
    ["Hosting and upkeep", ["hosting", "maintenance"]],
  ];
  const body = sections
    .filter(([, topics]) => topics.some(wanted))
    .map(([title, topics]) => section(title, topics));
  const excluded = confirmedText(points, ["exclusion"]);
  if (excluded.length) body.push(`Not included\n${excluded.map((t) => `- ${t}`).join("\n")}`);
  const other = confirmedText(points, ["other"]);
  if (other.length) body.push(`Other points\n${other.map((t) => `- ${t}`).join("\n")}`);

  const status = readiness(points, type);
  const head = status.ready
    ? "Status: ready to start"
    : `Status: draft. Still open: ${status.open.map((s) => s.label.toLowerCase()).join(", ")}`;
  return ["PROJECT BRIEF", head, ...body].join("\n\n");
}

export function checklist(points: Point[]): string {
  const items = confirmedText(points, ["deliverable", "features", "pages", "formats"]);
  if (!items.length) return `[ ] Deliverables: ${TBC}`;
  return items.map((t) => `[ ] ${t}`).join("\n");
}

export function clientMessage(points: Point[], type: ProjectType): string {
  const list = questions(points, type);
  if (!list.length) return "Thanks, I have everything I need to start.";
  return [
    "Thanks for the details. Before I start, could you answer these?",
    "",
    ...list.map((q, i) => `${i + 1}. ${q}`),
  ].join("\n");
}

/** Swaps emails and phone numbers for placeholders. */
export function hideContacts(text: string): string {
  return text
    .replace(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, "[email]")
    .replace(/(?<![\w,₹$])(?<!(?:rs\.?|inr) )(?:\+\d{1,3}[\s-]?)?(?:\d{5}[\s-]?\d{5}|\d{3}[\s-]\d{3}[\s-]\d{4}|\d{10})(?![\w,])/gi, "[phone]");
}
