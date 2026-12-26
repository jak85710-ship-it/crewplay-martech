import type { Day, Level, Slot, Sport } from "@/lib/types";

export const SPORTS: Sport[] = ["羽球", "匹克球", "排球", "桌球", "籃球", "棒球", "玉米洞", "場館"];
export const CITIES = [
  "台北市",
  "新北市",
  "桃園市",
  "新竹市",
  "新竹縣",
  "台中市",
  "彰化縣",
  "嘉義市",
  "嘉義縣",
  "台南市",
  "高雄市",
  "屏東縣",
  "宜蘭縣",
  "花蓮縣",
];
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

export const levelLabel = (level: string) =>
  LEVELS.find((l) => l.value === level)?.label ?? level;
