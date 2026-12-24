import type {
  ChannelId,
  Day,
  FunnelStep,
  Level,
  Slot,
  Sport,
} from "./types";

export interface MockSession {
  id: string;
  venue: string;
  host: string;
  sport: Sport;
  city: string;
  district: string;
  day: Day;
  slot: Slot;
  timeLabel: string;
  level: Level;
  price: number;
  spotsLeft: number;
}

export const MOCK_SESSIONS: MockSession[] = [
  { id: "s1", venue: "板橋體育館羽球場", host: "阿凱", sport: "羽球", city: "新北市", district: "板橋", day: "週三", slot: "evening", timeLabel: "19:30-21:30", level: "intermediate", price: 180, spotsLeft: 3 },
  { id: "s2", venue: "新莊運動中心", host: "小美", sport: "羽球", city: "新北市", district: "新莊", day: "週三", slot: "evening", timeLabel: "20:00-22:00", level: "beginner", price: 150, spotsLeft: 5 },
  { id: "s3", venue: "板橋民生羽球館", host: "Eric", sport: "羽球", city: "新北市", district: "板橋", day: "週六", slot: "afternoon", timeLabel: "15:00-17:00", level: "intermediate", price: 200, spotsLeft: 2 },
  { id: "s4", venue: "中山羽球館", host: "老張", sport: "羽球", city: "台北市", district: "中山", day: "週二", slot: "evening", timeLabel: "20:00-22:00", level: "advanced", price: 250, spotsLeft: 4 },
  { id: "s5", venue: "大安桌球館", host: "阿宏", sport: "桌球", city: "台北市", district: "大安", day: "週四", slot: "evening", timeLabel: "19:00-21:00", level: "intermediate", price: 120, spotsLeft: 6 },
  { id: "s6", venue: "板橋桌球俱樂部", host: "李館長", sport: "桌球", city: "新北市", district: "板橋", day: "週日", slot: "afternoon", timeLabel: "14:00-16:00", level: "beginner", price: 100, spotsLeft: 4 },
  { id: "s7", venue: "三重綜合體育館", host: "大雄", sport: "籃球", city: "新北市", district: "三重", day: "週五", slot: "evening", timeLabel: "20:00-22:00", level: "intermediate", price: 100, spotsLeft: 7 },
  { id: "s8", venue: "信義籃球場", host: "阿德", sport: "籃球", city: "台北市", district: "信義", day: "週日", slot: "morning", timeLabel: "09:00-11:00", level: "advanced", price: 150, spotsLeft: 3 },
  { id: "s9", venue: "西屯羽球館", host: "小陳", sport: "羽球", city: "台中市", district: "西屯", day: "週四", slot: "evening", timeLabel: "19:30-21:30", level: "intermediate", price: 180, spotsLeft: 5 },
  { id: "s10", venue: "內湖運動中心", host: "Amy", sport: "羽球", city: "台北市", district: "內湖", day: "週一", slot: "evening", timeLabel: "20:00-22:00", level: "beginner", price: 160, spotsLeft: 6 },
  { id: "s11", venue: "中和匹克球場", host: "Joe", sport: "匹克球", city: "新北市", district: "中和", day: "週六", slot: "morning", timeLabel: "08:00-10:00", level: "beginner", price: 200, spotsLeft: 8 },
];

export const MOCK_CRM_FEATURES = [
  { id: "f-billing", title: "自動對帳與收費", pain: "人工對帳／收費", desc: "球局報名、收款、對帳一次完成，省下每週數小時的人工作業。" },
  { id: "f-fill", title: "空檔智慧推播", pain: "場地空檔難填", desc: "偵測未滿場次，自動推播給符合偏好的球友。" },
  { id: "f-waitlist", title: "候補與缺人補位", pain: "缺人湊團", desc: "臨時缺人時自動通知候補名單，快速補滿。" },
  { id: "f-credit", title: "出席信用分與押金", pain: "臨時取消／放鴿子", desc: "以出席紀錄降低放鴿子，必要時啟用押金機制。" },
  { id: "f-schedule", title: "固定班表排程", pain: "排程混亂", desc: "固定球局一鍵排程、自動提醒，不再手動貼文通知。" },
] as const;

export interface ChannelBaseline {
  id: ChannelId;
  label: string;
  costTwd: number;
  steps: Record<FunnelStep, number>;
}

export const MOCK_CHANNELS: ChannelBaseline[] = [
  { id: "fb_group", label: "Facebook 社團", costTwd: 0, steps: { reached: 4200, captured: 310, recommended: 280, replied: 96, trial: 41, paid: 12 } },
  { id: "ig_reels", label: "Instagram Reels", costTwd: 6000, steps: { reached: 9800, captured: 260, recommended: 235, replied: 70, trial: 28, paid: 7 } },
  { id: "line_oa", label: "LINE 官方帳號", costTwd: 1500, steps: { reached: 1500, captured: 380, recommended: 360, replied: 190, trial: 95, paid: 31 } },
  { id: "offline_qr", label: "場館 QR 立牌", costTwd: 2400, steps: { reached: 2300, captured: 210, recommended: 190, replied: 85, trial: 52, paid: 19 } },
  { id: "referral", label: "轉介紹", costTwd: 0, steps: { reached: 300, captured: 90, recommended: 88, replied: 60, trial: 38, paid: 17 } },
];

export const FUNNEL_STEPS: { id: FunnelStep; label: string }[] = [
  { id: "reached", label: "觸達" },
  { id: "captured", label: "興趣捕捉" },
  { id: "recommended", label: "收到推薦" },
  { id: "replied", label: "回覆跟進" },
  { id: "trial", label: "開通試用" },
  { id: "paid", label: "付費轉換" },
];

export interface MockMember {
  id: string;
  name: string;
  sport: Sport;
  city: string;
  district: string;
  level: Level;
  days: Day[];
  slots: Slot[];
  plan: "trial" | "free" | "paid";
  trialDay?: number;
  lastActiveDays: number;
  sessions30d: number;
}

export const MOCK_MEMBERS: MockMember[] = [
  { id: "m1", name: "小宇", sport: "羽球", city: "新北市", district: "板橋", level: "intermediate", days: ["週三"], slots: ["evening"], plan: "paid", lastActiveDays: 2, sessions30d: 6 },
  { id: "m2", name: "Joyce", sport: "羽球", city: "台北市", district: "內湖", level: "beginner", days: ["週一"], slots: ["evening"], plan: "trial", trialDay: 8, lastActiveDays: 8, sessions30d: 0 },
  { id: "m3", name: "阿豪", sport: "桌球", city: "台北市", district: "大安", level: "intermediate", days: ["週四"], slots: ["evening"], plan: "free", lastActiveDays: 21, sessions30d: 1 },
  { id: "m4", name: "Kevin", sport: "籃球", city: "新北市", district: "三重", level: "intermediate", days: ["週五"], slots: ["evening"], plan: "paid", lastActiveDays: 45, sessions30d: 0 },
  { id: "m5", name: "Mina", sport: "匹克球", city: "新北市", district: "中和", level: "beginner", days: ["週六"], slots: ["morning"], plan: "trial", trialDay: 3, lastActiveDays: 1, sessions30d: 2 },
  { id: "m6", name: "老王", sport: "羽球", city: "台中市", district: "西屯", level: "intermediate", days: ["週四"], slots: ["evening"], plan: "free", lastActiveDays: 12, sessions30d: 1 },
];
