import type { ProjectType } from "./types";

export const SAMPLES: { name: string; type: ProjectType; text: string }[] = [
  {
    name: "Bakery website",
    type: "website",
    text: "Hi, we need a modern website for our bakery quickly. It should show our menu and let people contact us. Keep it simple. Budget is around Rs 25,000.",
  },
  {
    name: "Gym app",
    type: "app",
    text: "We want an Android app for our gym. Members should sign up, book classes with online booking and get reminders. No online payment for now. Maybe a chat later. We will send the class timetable. Need it by 15 March.",
  },
  {
    name: "Event poster",
    type: "design",
    text: "Can you make a poster for our college fest? Something catchy and not too expensive. We need it in 10 days, and I will share the sponsor logos.",
  },
];
