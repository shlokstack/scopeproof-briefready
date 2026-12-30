import { describe, expect, it } from "vitest";
import { reviewRequest } from "@/lib/analyze";
import { merge, verify, type Proposal } from "@/lib/evidence";
import { locate } from "@/lib/language";
import { brief, hideContacts, questions, readiness, TBC } from "@/lib/output";
import { SAMPLES } from "@/lib/samples";
import type { Point } from "@/lib/types";

const bakery = SAMPLES[0].text;
const has = (points: Point[], status: string, topic: string) =>
  points.filter((p) => p.status === status && p.topic === topic);
const proposal = (over: Partial<Proposal>): Proposal => ({
  text: "A point",
  quote: "",
  topic: "other",
  status: "confirmed",
  question: "",
  ...over,
});

describe("rule-based review", () => {
  const points = reviewRequest(bakery, "website");

  it("confirms what was stated", () => {
    expect(has(points, "confirmed", "deliverable")[0].quote).toBe("website for our bakery");
    expect(has(points, "confirmed", "features").map((p) => p.text)).toEqual(["Menu", "Way to contact"]);
  });

  it("flags vague words and hedged amounts", () => {
    const unclear = points.filter((p) => p.status === "unclear").map((p) => p.quote);
    expect(unclear).toEqual(expect.arrayContaining(["modern", "quickly", "simple", "Rs 25,000"]));
  });

  it("lists missing decisions", () => {
    const missing = points.filter((p) => p.status === "missing").map((p) => p.topic);
    expect(missing).toEqual(expect.arrayContaining(["content", "pages", "done", "hosting"]));
  });

  it("quotes only words that are in the request", () => {
    for (const sample of SAMPLES) {
      for (const p of reviewRequest(sample.text, sample.type)) {
        if (p.span) expect(sample.text.slice(p.span.start, p.span.end)).toBe(p.quote);
        if (p.status !== "missing") expect(p.quote).not.toBe("");
      }
    }
  });

  it("reads 'no online payment' as an exclusion, not a feature", () => {
    const p = reviewRequest("We do not need online payment. Add a gallery.", "website");
    expect(has(p, "confirmed", "exclusion")[0].text).toBe("Not wanted: online payment");
    expect(has(p, "confirmed", "features").map((x) => x.text)).toEqual(["Photo gallery"]);
  });

  it("keeps a hedge inside its own clause", () => {
    const p = reviewRequest("We need a gallery, maybe a blog.", "website");
    expect(has(p, "confirmed", "features").map((x) => x.text)).toEqual(["Photo gallery"]);
    expect(has(p, "unclear", "features").map((x) => x.text)).toEqual(["Blog"]);
  });

  it("does not confirm something that was only asked", () => {
    const p = reviewRequest("Can you add a booking system?", "website");
    expect(has(p, "confirmed", "features")).toHaveLength(0);
  });

  it("handles an empty or unrelated request", () => {
    const p = reviewRequest("hello there", "website");
    expect(p.every((x) => x.status === "missing")).toBe(true);
  });
});

describe("Evidence Lock", () => {
  it("throws away a quote that is not in the request", () => {
    expect(verify(bakery, proposal({ quote: "5 page website" }))).toBeNull();
  });

  it("ignores only capitals and spacing when matching", () => {
    expect(locate(bakery, "Website   for OUR bakery")).not.toBeNull();
    expect(locate(bakery, "website for the bakery")).toBeNull();
    expect(locate("a category", "cat")).toBeNull();
  });

  it("rejects an invented number", () => {
    const p = verify(bakery, proposal({ text: "A 5 page website", quote: "website for our bakery" }));
    expect(p?.status).toBe("unclear");
    expect(p?.text).toBe("website for our bakery");
  });

  it("rejects an invented name", () => {
    const p = verify(bakery, proposal({ text: "Pay with Razorpay", quote: "let people contact us" }));
    expect(p?.status).toBe("unclear");
  });

  it("sees a 'not' that a cut-off quote left out", () => {
    const source = "We do not need online payment.";
    const p = verify(source, proposal({ topic: "features", quote: "need online payment" }));
    expect(p?.status).toBe("unclear");
  });

  it("does not confirm a hedged detail", () => {
    const p = verify(bakery, proposal({ topic: "budget", quote: "Rs 25,000" }));
    expect(p?.status).toBe("unclear");
  });

  it("counts rejected proposals and keeps rule flags", () => {
    const rules = reviewRequest(bakery, "website");
    const result = merge(
      bakery,
      rules,
      [proposal({ quote: "includes hosting" }), proposal({ topic: "design", quote: "modern" })],
      "website",
    );
    expect(result.rejected).toBe(1);
    expect(result.added).toBe(0);
  });
});

describe("outputs", () => {
  const points = reviewRequest(bakery, "website");

  it("builds the brief from confirmed points only", () => {
    const text = brief(points, "website");
    expect(text).toContain("- Website for our bakery");
    expect(text).toContain(TBC);
    expect(text).not.toContain("25,000");
    expect(text).not.toMatch(/modern|quickly/);
  });

  it("asks about scope, date and price before small things", () => {
    const list = questions(points, "website");
    const at = (word: string) => list.findIndex((q) => q.includes(word));
    expect(at("quickly")).toBeGreaterThanOrEqual(0);
    expect(at("quickly")).toBeLessThan(at("domain name"));
  });

  it("asks about a pinned point first", () => {
    const hosting = points.find((p) => p.topic === "hosting")!;
    const pinned = points.map((p) => (p === hosting ? { ...p, pinned: true } : p));
    expect(questions(pinned, "website")[0]).toBe(hosting.question);
  });

  it("is not ready while a blocker is open", () => {
    expect(readiness(points, "website").ready).toBe(false);
  });

  it("hides emails and phone numbers but not budgets", () => {
    expect(hideContacts("Mail a@b.com or call +91 98765 43210. Budget Rs 25000.")).toBe(
      "Mail [email] or call [phone]. Budget Rs 25000.",
    );
  });
});
