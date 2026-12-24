import type { Day, Level, Slot, Sport } from "@/lib/types";

export const SPORTS: Sport[] = ["羽球", "桌球", "籃球", "匹克球"];
export const CITIES = ["台北市", "新北市", "桃園市", "台中市", "高雄市"];
export const DAYS: Day[] = ["週一", "週二", "週三", "週四", "週五", "週六", "週日"];
export const LEVELS: { value: Level; label: string }[] = [
  { value: "beginner", label: "初階" },
  { value: "intermediate", label: "中階" },
  { value: "advanced", label: "進階" },
];
export const SLOTS: { value: Slot; label: string }[] = [
  { value: "morning", label: "早上" },
  { value: "afternoon", label: "下午" },
  { value: "evening", label: "晚上" },
];
export const BUDGETS: { value: number | null; label: string }[] = [
  { value: 150, label: "150 以內" },
  { value: 200, label: "200 以內" },
  { value: 300, label: "300 以內" },
  { value: null, label: "不限" },
];

export const levelLabel = (level: Level) =>
  LEVELS.find((l) => l.value === level)?.label ?? level;
export const slotLabel = (slot: Slot) =>
  SLOTS.find((s) => s.value === slot)?.label ?? slot;
