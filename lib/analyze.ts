import { CHECKLISTS } from "./checklist";
import { clauses, HEDGES, locate, NEGATION, sentences, VAGUE_TERMS, type Piece } from "./language";
import type { Point, ProjectType, Span, Topic } from "./types";

export const MAX_LENGTH = 5000;

const DELIVERABLE =
  /\b(?:web ?site|(?<=\b(?:a|an|new|our|my) )site|web ?page|landing page|web app(?:lication)?|mobile app(?:lication)?|android app|ios app|app|online (?:store|shop)|e-?commerce (?:site|store)|portfolio|dashboard|logo|brochure|poster|flyer|banner|blog|chat ?bot|business cards?|visiting cards?|presentation)\b(?:\s+for\s+(?:our|my|a|an|the)\s+(?:[\p{L}'-]+\s){0,2}?(?:business|company|shop|store|restaurant|bakery|cafe|clinic|school|college|gym|salon|hotel|studio|agency|startup|brand|ngo|event|team|club))?/giu;

const FEATURES: [RegExp, string][] = [
  [/\bmenu\b/i, "Menu"],
  [/\bcontact(?: form| page| us)?\b/i, "Way to contact"],
  [/\b(?:photo |image )?gallery\b/i, "Photo gallery"],
  [/\b(?:online )?(?:booking|appointments?|reservations?)\b/i, "Booking"],
  [/\b(?:online )?payments?\b|\bpayment gateway\b|\bpay online\b|\bpay(?:ing)? (?:using|by|with|via|through)\b|\bupi\b/i, "Online payment"],
  [/\bonline order(?:ing|s)?\b|\border online\b|\btake orders\b|\b(?:users|customers|people|visitors) can (?:buy|purchase|order)\b/i, "Online ordering"],
  [/\bshopping cart\b|\bcart\b|\bcheckout\b/i, "Cart and checkout"],
  [/\b(?:log ?in|sign ?in|sign ?up|registration|user accounts?)\b/i, "Sign up and login"],
  [/\bsearch\b/i, "Search"],
  [/\b(?:google )?map\b|\blocation\b/i, "Location or map"],
  [/\bblog\b/i, "Blog"],
  [/\btestimonials?\b|\breviews?\b|\bfeedback form\b/i, "Reviews or testimonials"],
  [/\babout(?: us)?(?: page| section)\b|\babout us\b/i, "About section"],
  [/\badmin (?:panel|dashboard|page)\b/i, "Admin panel"],
  [/\bnewsletter\b/i, "Newsletter"],
  [/\b(?:live )?chat\b|\bchat ?bot\b/i, "Chat"],
  [/\bwhats ?app\b/i, "WhatsApp"],
  [/\bnotifications?\b|\breminders?\b/i, "Notifications"],
  [/\bproduct (?:list(?:ing)?|catalog(?:ue)?|pages?)\b|\bcatalog(?:ue)?\b|\bproducts\b/i, "Product list"],
  [/\bprice list\b|\bpricing\b/i, "Pricing"],
  [/\bprofiles?\b/i, "Profiles"],
  [/\btimings?\b|\bopening hours\b/i, "Timings"],
  [/\b(?:multiple languages|multi-?lingual|hindi|gujarati)\b/i, "Extra languages"],
  [/\bsocial media(?: links)?\b|\binstagram\b|\bfacebook\b/i, "Social media"],
  [/\banalytics\b|\breports?\b/i, "Reports or analytics"],
];

type Rule = { topic: Topic; pattern: RegExp; text: (match: string) => string };

const MONTHS =
  "january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sep|sept|oct|nov|dec";

const RULES: Rule[] = [
  {
    topic: "deadline",
    pattern: new RegExp(
      `\\b(?:(?:by|before|on|until|deadline(?: is)?:?)\\s+(?:\\d{1,2}(?:st|nd|rd|th)?\\s+(?:of\\s+)?(?:${MONTHS})(?:\\s+\\d{4})?|(?:${MONTHS})\\s+\\d{1,2}(?:st|nd|rd|th)?|\\d{1,2}[/-]\\d{1,2}(?:[/-]\\d{2,4})?|next (?:week|month|monday|tuesday|wednesday|thursday|friday)|monday|tuesday|wednesday|thursday|friday|saturday|sunday|diwali|christmas|new year|the (?:end|start) of (?:the )?(?:week|month|year))|(?:in|within)\\s+(?:\\d+(?:\\s*(?:-|to)\\s*\\d+)?|a|one|two|three|four|six)\\s+(?:days?|weeks?|months?)|next (?:week|month)|(?:end|start) of (?:the )?(?:week|month|year))\\b`,
      "gi",
    ),
    text: (m) => `Deadline: ${m.replace(/^deadline(?: is)?:?\s*/i, "")}`,
  },
  {
    topic: "budget",
    pattern:
      /(?:(?:₹|\brs\.?|\binr|\$|\busd|€|£)\s?\d[\d,]*(?:\.\d+)?(?:\s?(?:k|lakhs?|thousand))?(?:\s*(?:-|to)\s*(?:₹|rs\.?|\$)?\s?\d[\d,]*(?:\s?(?:k|lakhs?|thousand))?)?|\b\d[\d,]*\s?(?:rupees|dollars|inr|usd|k budget|lakhs?)\b|\bbudget\s+(?:is\s+|of\s+)?(?:around\s+|about\s+)?\d[\d,]*k?\b)/gi,
    text: (m) => `Budget: ${m.replace(/^budget\s+(?:is\s+|of\s+)?/i, "")}`,
  },
  {
    topic: "pages",
    pattern: /\b(?:\d+(?:\s*(?:-|to)\s*\d+)?|one|two|three|four|five|six|seven|eight|nine|ten|single)[- ](?:pages?|screens?)\b/gi,
    text: (m) => `Size: ${m}`,
  },
  {
    topic: "platform",
    pattern: /\b(?:android|ios|iphone|mobile[- ]friendly|responsive|works? on (?:mobile|phones?)|wordpress|shopify|wix|react(?: native)?|flutter)\b/gi,
    text: (m) => `Platform or technology: ${m}`,
  },
  {
    topic: "design",
    pattern: /\b(?:(?:similar to|like|inspired by|same as)\s+(?:https?:\/\/\S+|(?:www\.)?[\w-]+\.(?:com|in|org|net|io)\b)|(?:our|my|the|existing) (?:logo|brand colou?rs|brand guidelines))/gi,
    text: (m) => `Design reference: ${m}`,
  },
  {
    topic: "audience",
    pattern: /\b(?:(?:target audience|audience|users|customers) (?:is|are|will be) [^,.;\n]+|(?:aimed at|meant for) [^,.;\n]+)/gi,
    text: (m) => `Audience: ${m}`,
  },
  {
    topic: "purpose",
    pattern: /\b(?:so (?:that )?(?:customers|people|users|visitors|clients|we|they) can [^,.;\n]+|(?:goal|aim|purpose) is [^,.;\n]+)/gi,
    text: (m) => `Goal: ${m}`,
  },
  {
    topic: "revisions",
    pattern: /\b(?:\d+|one|two|three|unlimited) (?:rounds? of )?(?:revisions?|changes)\b/gi,
    text: (m) => `Revisions: ${m}`,
  },
  {
    topic: "hosting",
    pattern: /\b(?:we|i) (?:already )?(?:have|own|bought) (?:a |the |our |my )?(?:domain|hosting)[^,.;\n]*/gi,
    text: (m) => m,
  },
];

/** "We will send the photos", "you need to write the text" */
const RESPONSIBILITY =
  /\b(?:we|i|you|our (?:team|staff)|the client)\s+(?:will|shall|can|would|'ll|need to|have to|should|must)\s+(?:also\s+)?(?:provide|send|share|give|write|supply|handle|take care of|upload|arrange|create|design)\b[^,.;\n]*/gi;

const CONTENT = /\b(?:photos?|pictures?|images?|text|content|copy|write[- ]?ups?|descriptions?|timetable|schedule|logos?|details|menu|price list)\b/i;

const sentenceCase = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Returns why a clause cannot be treated as decided, or undefined when it can. */
export function doubt(clause: string, isQuestion: boolean): string | undefined {
  const hedge = HEDGES.exec(clause);
  if (hedge) return `"${hedge[0]}" shows this is not settled.`;
  if (isQuestion) return "It was asked as a question, not stated.";
  return undefined;
}

export function reviewRequest(source: string, type: ProjectType): Point[] {
  const found: Omit<Point, "id">[] = [];
  const add = (
    topic: Topic,
    text: string,
    span: Span,
    reason: string | undefined,
    question?: string,
  ) => {
    const quote = source.slice(span.start, span.end);
    const clash = found.some((p) => p.topic === topic && p.text.toLowerCase() === text.toLowerCase());
    if (clash) return;
    found.push({
      status: reason ? "unclear" : "confirmed",
      topic,
      text,
      quote,
      span,
      reason,
      question: reason ? (question ?? `Can you confirm this: "${quote}"?`) : undefined,
      source: "rules",
    });
  };
  const at = (base: Piece, index: number, length: number): Span => ({
    start: base.start + index,
    end: base.start + index + length,
  });

  for (const sentence of sentences(source)) {
    for (const clause of clauses(sentence)) {
      const reason = doubt(clause.text, sentence.question);

      for (const m of clause.text.matchAll(DELIVERABLE)) {
        // "no app needed" is an exclusion, handled below.
        if (NEGATION.test(clause.text.slice(0, m.index))) {
          add("exclusion", `Not wanted: ${m[0].toLowerCase()}`, clause, reason);
          continue;
        }
        // A blog or chatbot is the project only when it is what they ask to have built.
        if (/^(?:blog|chat ?bot)/i.test(m[0]) && !/\b(?:need|want|build|make|create|design)\s+(?:a|an)\s+$/i.test(clause.text.slice(0, m.index))) continue;
        add("deliverable", sentenceCase(m[0]), at(clause, m.index, m[0].length), reason);
        // Only the first thing named in a clause is the deliverable.
        break;
      }

      for (const [pattern, label] of FEATURES) {
        const m = pattern.exec(clause.text);
        if (!m) continue;
        // "a blog" or "a chatbot" named as the thing to build is already the deliverable.
        if (found.some((p) => p.topic === "deliverable" && p.text.toLowerCase() === m[0].toLowerCase())) continue;
        const before = clause.text.slice(0, m.index);
        const after = clause.text.slice(m.index + m[0].length);
        const negated = NEGATION.test(before) || /^\s*(?:is\s+|are\s+)?not (?:needed|required|necessary|wanted)/i.test(after);
        if (negated) add("exclusion", `Not wanted: ${label.toLowerCase()}`, clause, reason);
        else add("features", label, clause, reason);
      }

      for (const rule of RULES) {
        for (const m of clause.text.matchAll(rule.pattern)) {
          add(rule.topic, sentenceCase(rule.text(m[0])), at(clause, m.index, m[0].length), reason);
        }
      }

      const duties = [...clause.text.matchAll(RESPONSIBILITY)];
      for (const m of duties) {
        const topic: Topic = CONTENT.test(m[0]) ? "content" : "responsibility";
        add(topic, `Responsibility: ${m[0]}`, at(clause, m.index, m[0].length), reason);
      }

      for (const term of VAGUE_TERMS) {
        for (const m of clause.text.matchAll(term.pattern)) {
          add(
            term.topic,
            `"${m[0]}" is not specific`,
            at(clause, m.index, m[0].length),
            "A vague word, not a decision.",
            term.question(m[0].toLowerCase()),
          );
        }
      }
    }
  }

  flagClashes(found);
  return finish(found, type);
}

/** Two answers to the same thing are not an answer: neither stays Confirmed. */
function flagClashes(found: Omit<Point, "id">[]) {
  const doubtful = (points: Omit<Point, "id">[], reason: string, question: string) => {
    for (const p of points) Object.assign(p, { status: "unclear", reason, question });
  };
  for (const [topic, what] of [["deadline", "deadlines"], ["budget", "budgets"]] as const) {
    const all = found.filter((p) => p.topic === topic && p.span);
    const values = [...new Set(all.map((p) => p.text.replace(/^\w+: (?:by |before |on )?/i, "").toLowerCase()))];
    if (values.length > 1 && all.every((p) => p.status === "confirmed"))
      doubtful(all, `The request gives different ${what}.`, `You mentioned ${values.join(" and ")}. Which one is right?`);
  }
  for (const no of found.filter((p) => p.topic === "exclusion")) {
    const name = no.text.replace("Not wanted: ", "");
    const yes = found.filter((p) => p.topic === "features" && p.text.toLowerCase() === name);
    if (yes.length)
      doubtful([no, ...yes], "The request both asks for this and rules it out.", `Should ${name} be included or not?`);
  }
}

/** Orders points, adds what the checklist says is missing and gives everything an id. */
export function finish(found: Omit<Point, "id">[], type: ProjectType): Point[] {
  const checklist = CHECKLISTS[type];
  const covered = new Set(found.map((p) => p.topic));
  const missing: Omit<Point, "id">[] = checklist
    .filter((s) => !covered.has(s.topic))
    .map((s) => ({
      status: "missing",
      topic: s.topic,
      text: s.label,
      quote: "",
      span: null,
      reason: "The request does not mention this.",
      question: s.question,
      source: "rules",
    }));
  const order = (p: Omit<Point, "id">) => p.span?.start ?? Number.MAX_SAFE_INTEGER;
  return [...[...found].sort((a, b) => order(a) - order(b)), ...missing].map((p, i) => ({
    ...p,
    id: `p${i}`,
  }));
}

export { locate };
