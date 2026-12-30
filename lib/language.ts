import type { Span, Topic } from "./types";

/** Words that sound like a decision but are not one, with the question that settles each. */
export const VAGUE_TERMS: { pattern: RegExp; topic: Topic; question: (word: string) => string }[] = [
  {
    pattern: /\b(modern|simple|clean|nice|good[- ]looking|look(?:s|ing)? good|professional|attractive|cool|beautiful|elegant|minimal(?:ist)?|catchy|premium|sleek|fresh|vibrant|stylish|creative|eye[- ]catching)\b/gi,
    topic: "design",
    question: (w) => `You mentioned "${w}". Can you share one or two examples whose style you like?`,
  },
  {
    pattern: /\b(quickly|quick|soon|asap|a\.s\.a\.p\.?|urgent(?:ly)?|immediately|in no time|as early as possible)\b/gi,
    topic: "deadline",
    question: (w) => `You wrote "${w}". By what exact date do you need this?`,
  },
  {
    pattern: /\b(cheap|affordable|low[- ]cost|low budget|reasonable|nothing too expensive|budget[- ]friendly)\b/gi,
    topic: "budget",
    question: (w) => `You wrote "${w}". What amount have you set aside for this?`,
  },
  {
    pattern: /\b(etc\.?|and so on|and more|stuff|things like that|a few|some|several|basic|standard|proper|everything|all the usual)\b/gi,
    topic: "features",
    question: (w) => `You wrote "${w}". Can you list exactly what should be included?`,
  },
  {
    pattern: /\b(user[- ]friendly|easy to use|fast|smooth|interactive|dynamic|scalable|robust|high[- ]quality|seo[- ]friendly|better|improve[d]?)\b/gi,
    topic: "done",
    question: (w) => `How would you check that it is "${w}"? What must it do for you to accept it?`,
  },
];

/** Words that soften a statement, so the detail beside them is not yet decided. */
export const HEDGES =
  /\b(maybe|might|may be|perhaps|possibly|probably|if possible|if we can|around|about|approx(?:imately)?|roughly|or so|not sure|thinking (?:of|about)|we could|could also|something like|or something|kind of|sort of|ideally|preferably|up ?to|at least|flexible|let'?s see|tbd)\b|~/i;

/** "don't need", "no online payment", "without a login" */
export const NEGATION =
  /\b(no need (?:for|to)|not (?:need(?:ed)?|required|necessary|want(?:ed)?)|(?:do|does|will|would|wo)(?: not|n'?t) (?:need|want|require|include)|without|skip|exclude[d]?|no)\b/i;

export type Piece = Span & { text: string };

function pieces(source: string, separator: RegExp, offset = 0): Piece[] {
  const out: Piece[] = [];
  let from = 0;
  const push = (to: number) => {
    const raw = source.slice(from, to);
    const text = raw.trim();
    if (!text) return;
    const start = offset + from + raw.indexOf(text);
    out.push({ start, end: start + text.length, text });
  };
  for (const m of source.matchAll(separator)) {
    push(m.index);
    from = m.index + m[0].length;
  }
  push(source.length);
  return out;
}

/** Splits on sentence ends and new lines, keeping "Rs. 500", "e.g." and "example.com" whole. */
export function sentences(source: string): (Piece & { question: boolean })[] {
  return pieces(source, /(?<!\b(?:rs|e\.g|i\.e|approx|no|vs))[.!?]+(?=\s|$)|\n+|;\s*/gi).map((s) => ({
    ...s,
    question: source[s.end] === "?",
  }));
}

/** Smaller parts of one sentence, so a hedge or "no" only affects the words it belongs to. */
export function clauses(sentence: Piece): Piece[] {
  return pieces(
    sentence.text,
    /,(?!\d)\s*|\s+(?:but|although|though|however|whereas)\s+|\s+and\s+(?=(?:we|i|you|it|they|the|maybe|also|need|want|should)\b)/gi,
    sentence.start,
  );
}

const normalise = (s: string) => s.toLowerCase().replace(/[‘’]/g, "'").replace(/[“”]/g, '"');

/**
 * Finds a quote in the request, ignoring only capitals, spacing and curly quotes.
 * Returns null when the words are not there.
 */
export function locate(source: string, quote: string): Span | null {
  const words = normalise(quote).trim().split(/\s+/).filter(Boolean);
  if (!words.length) return null;
  const escaped = words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("\\s+");
  const startsWord = /^[\p{L}\p{N}]/u.test(words[0]) ? "(?<![\\p{L}\\p{N}])" : "";
  const endsWord = /[\p{L}\p{N}]$/u.test(words[words.length - 1]) ? "(?![\\p{L}\\p{N}])" : "";
  const m = new RegExp(startsWord + escaped + endsWord, "u").exec(normalise(source));
  return m ? { start: m.index, end: m.index + m[0].length } : null;
}
