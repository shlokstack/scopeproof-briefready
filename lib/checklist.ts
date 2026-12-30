import type { ProjectType, Topic } from "./types";

export type Slot = {
  topic: Topic;
  label: string;
  question: string;
  /** A blocker must be answered before work starts. */
  blocker: boolean;
};

const slot = (topic: Topic, label: string, question: string, blocker = false): Slot => ({
  topic,
  label,
  question,
  blocker,
});

// Listed in the order the questions should be asked: scope first, then date and price.
const scope = (what: string): Slot[] => [
  slot("deliverable", "What is being built", `What exactly do you want us to make (${what})?`, true),
  slot("features", "What it must do", "What must it do? Please list the features you cannot do without.", true),
];
const dateAndPrice: Slot[] = [
  slot("deadline", "Deadline", "By what date do you need it finished?", true),
  slot("budget", "Budget", "What is your budget, and what should it cover?", true),
];
const agreement: Slot[] = [
  slot("done", "Definition of done", "How will we both know the work is finished and accepted?", true),
  slot("revisions", "Revisions", "How many rounds of changes should be included?"),
];
const people: Slot[] = [
  slot("purpose", "Goal of the project", "What is the main thing this should achieve for you?"),
  slot("audience", "Who it is for", "Who will use or see this?"),
];

export const CHECKLISTS: Record<ProjectType, Slot[]> = {
  website: [
    ...scope("for example a landing page, a company site or an online store"),
    slot("content", "Text and photos", "Who will provide the text and photos, and by when?", true),
    ...dateAndPrice,
    slot("pages", "Pages", "Which pages do you need?", true),
    ...agreement,
    slot("contact", "How visitors contact you", "Should visitors reach you by form, phone, email or WhatsApp?"),
    slot("hosting", "Domain and hosting", "Do you already have a domain name and hosting? If not, who arranges and pays?"),
    slot("design", "Look and branding", "Do you have a logo, colours or example sites we should follow?"),
    ...people,
    slot("maintenance", "Upkeep after launch", "Who will update and maintain it after launch?"),
  ],
  app: [
    ...scope("for example a booking app or a delivery app"),
    slot("platform", "Platforms", "Should it run on Android, iPhone, the web, or more than one?", true),
    ...dateAndPrice,
    slot("content", "Content and data", "What data or content will the app use, and who provides it?", true),
    ...agreement,
    slot("hosting", "Servers and store accounts", "Who pays for servers and app store accounts, and whose name are they in?"),
    slot("design", "Look and branding", "Do you have a logo, colours or example apps we should follow?"),
    ...people,
    slot("maintenance", "Upkeep after launch", "Who fixes bugs and updates it after launch?"),
  ],
  design: [
    slot("deliverable", "What is being designed", "What exactly should be designed (logo, poster, brochure, something else)?", true),
    slot("content", "Text and images", "Who will provide the text, photos and existing logo, and by when?", true),
    ...dateAndPrice,
    slot("formats", "Sizes and file formats", "Which sizes and file formats do you need, and will it be printed or used on screen?", true),
    ...agreement,
    slot("design", "Style direction", "Can you share examples you like and colours to use or avoid?"),
    ...people,
  ],
  other: [
    ...scope("describe the end result"),
    ...dateAndPrice,
    slot("content", "Materials you provide", "What will you provide to us, and by when?", true),
    ...agreement,
    ...people,
  ],
};

export const PROJECT_TYPES: { value: ProjectType; label: string }[] = [
  { value: "website", label: "Website" },
  { value: "app", label: "App" },
  { value: "design", label: "Design" },
  { value: "other", label: "Other" },
];
