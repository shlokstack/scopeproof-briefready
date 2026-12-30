/**
 * Evidence Lock. The AI only proposes points; this file decides whether each one
 * may be called Confirmed.
 */
import { doubt, finish } from "./analyze";
import { clauses, locate, NEGATION, sentences, VAGUE_TERMS } from "./language";
import type { Point, ProjectType, Span, Topic } from "./types";

export type Proposal = {
  text: string;
  quote: string;
  topic: Topic;
  status: "confirmed" | "unclear";
  question: string;
};

const numbers = (s: string) => (s.match(/\d[\d,]*(?:\.\d+)?/g) ?? []).map((n) => n.replace(/,/g, ""));

/** Capitalised words after the first are treated as names that the client must have used. */
const names = (s: string) => s.split(/\s+/).slice(1).filter((w) => /^\p{Lu}[\p{L}\p{N}]+/u.test(w));

const hasVagueWord = (s: string) =>
  VAGUE_TERMS.some((t) => new RegExp(t.pattern.source, "i").test(s));

/** The clauses of the request that the quote sits in, so a cut-off quote cannot hide a "not". */
function context(source: string, span: Span) {
  let text = "";
  let question = false;
  for (const sentence of sentences(source)) {
    for (const clause of clauses(sentence)) {
      if (clause.start < span.end && clause.end > span.start) {
        text += clause.text + " ";
        question ||= sentence.question;
      }
    }
  }
  return { text, question };
}

/** Returns null when the quote is not in the request: the proposal is thrown away. */
export function verify(source: string, p: Proposal): Omit<Point, "id"> | null {
  const span = locate(source, p.quote);
  if (!span) return null;
  const quote = source.slice(span.start, span.end);
  const around = context(source, span);

  let reason: string | undefined;
  const unsupported = [
    ...numbers(p.text).filter((n) => !numbers(quote).includes(n)),
    ...names(p.text).filter((w) => !quote.toLowerCase().includes(w.toLowerCase().replace(/[^\p{L}\p{N}]/gu, ""))),
  ];
  if (unsupported.length) reason = `"${unsupported.join(", ")}" is not in the quoted words.`;
  else if (NEGATION.test(around.text) && p.topic !== "exclusion")
    reason = "The sentence says no or not. Check what the client meant.";
  else if (hasVagueWord(p.text)) reason = "It depends on a vague word.";
  else reason = doubt(around.text, around.question);
  if (!reason && p.status === "unclear") reason = "The wording leaves this open.";

  return {
    status: reason ? "unclear" : "confirmed",
    topic: p.topic,
    // A rejected rewording is replaced by the client's own words.
    text: unsupported.length ? quote : p.text,
    quote,
    span,
    reason,
    question: reason ? p.question || `Can you confirm this: "${quote}"?` : undefined,
    source: "ai",
  };
}

const overlaps = (a: Span, b: Span) => a.start < b.end && b.start < a.end;

/**
 * Adds verified AI points to the rule-based review. Rules win wherever both speak
 * about the same words, so the AI can add points but never soften a flag.
 */
export function merge(source: string, rules: Point[], proposals: Proposal[], type: ProjectType) {
  const found: Omit<Point, "id">[] = rules.filter((p) => p.status !== "missing");
  let added = 0;
  let rejected = 0;
  for (const proposal of proposals) {
    const point = verify(source, proposal);
    if (!point) {
      rejected++;
      continue;
    }
    const duplicate = found.some(
      (p) => p.topic === point.topic && p.span && overlaps(p.span, point.span!),
    );
    if (duplicate) continue;
    found.push(point);
    added++;
  }
  return { points: finish(found, type), added, rejected };
}
