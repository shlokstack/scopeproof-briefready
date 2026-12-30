export type ProjectType = "website" | "app" | "design" | "other";

export type Status = "confirmed" | "unclear" | "missing";

/** A decision every project of a given type needs. The id links points to the checklist. */
export type Topic =
  | "deliverable"
  | "features"
  | "exclusion"
  | "pages"
  | "purpose"
  | "audience"
  | "content"
  | "design"
  | "deadline"
  | "budget"
  | "responsibility"
  | "platform"
  | "contact"
  | "done"
  | "revisions"
  | "hosting"
  | "maintenance"
  | "formats"
  | "other";

export type Span = { start: number; end: number };

export type Point = {
  id: string;
  status: Status;
  topic: Topic;
  text: string;
  /** Exact words from the request. Empty only for missing or user-written points. */
  quote: string;
  span: Span | null;
  /** Why the point is not confirmed. */
  reason?: string;
  question?: string;
  source: "rules" | "ai" | "user";
  edited?: boolean;
  /** Marked by the user as important: its question is asked first. */
  pinned?: boolean;
};
