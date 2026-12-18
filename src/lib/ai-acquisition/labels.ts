import type { Day, Level, Persona, Slot } from "./types";

export const PERSONA_LABEL: Record<Persona, string> = {
  player: "一般球友",
  organizer: "團主",
  venue: "場館經營者",
};

export const LEVEL_LABEL: Record<Level, string> = {
  beginner: "初階",
  intermediate: "中階",
  advanced: "進階",
};

export const SLOT_LABEL: Record<Slot, string> = {
  morning: "早上",
  afternoon: "下午",
  evening: "晚上",
};

export const DAYS: Day[] = [
  "週一",
  "週二",
  "週三",
  "週四",
  "週五",
  "週六",
  "週日",
];
