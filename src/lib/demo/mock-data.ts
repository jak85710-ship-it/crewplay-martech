export type DemoSport = "badminton" | "table_tennis" | "basketball" | "other";

export const DEMO_SPORTS: { value: DemoSport; label: string }[] = [
  { value: "badminton", label: "羽球" },
  { value: "table_tennis", label: "桌球" },
  { value: "basketball", label: "籃球" },
  { value: "other", label: "其他" },
];

export function getSportLabel(sport: DemoSport): string {
  return DEMO_SPORTS.find((s) => s.value === sport)?.label ?? "運動";
}

interface ScheduleItem {
  time: string;
  sport: string;
  slots: string;
  status: "報名中" | "已滿團";
}

interface PaymentItem {
  name: string;
  amount: number;
  status: "已付款" | "待付款";
  method: string;
}

interface DemoMockData {
  schedule: ScheduleItem[];
  payments: PaymentItem[];
  stats: { sessions: string; fillRate: string; savedHours: string };
  defaultSlotPrice: number;
}

const TEMPLATES: Record<DemoSport, DemoMockData> = {
  badminton: {
    stats: { sessions: "4 場", fillRate: "78%", savedHours: "3hr" },
    defaultSlotPrice: 350,
    schedule: [
      { time: "週二 19:00", sport: "羽球", slots: "8/12", status: "報名中" },
      { time: "週四 20:00", sport: "羽球", slots: "12/12", status: "已滿團" },
      { time: "週六 09:00", sport: "羽球", slots: "4/10", status: "報名中" },
      { time: "週日 14:00", sport: "羽球", slots: "6/8", status: "報名中" },
    ],
    payments: [
      { name: "王小明", amount: 350, status: "已付款", method: "信用卡" },
      { name: "李小華", amount: 350, status: "已付款", method: "LINE Pay" },
      { name: "張大偉", amount: 350, status: "待付款", method: "—" },
    ],
  },
  table_tennis: {
    stats: { sessions: "5 場", fillRate: "85%", savedHours: "2.5hr" },
    defaultSlotPrice: 250,
    schedule: [
      { time: "週一 18:30", sport: "桌球", slots: "6/8", status: "報名中" },
      { time: "週三 20:00", sport: "桌球", slots: "8/8", status: "已滿團" },
      { time: "週五 19:00", sport: "桌球", slots: "3/6", status: "報名中" },
      { time: "週六 10:00", sport: "桌球", slots: "5/8", status: "報名中" },
      { time: "週日 16:00", sport: "桌球", slots: "8/8", status: "已滿團" },
    ],
    payments: [
      { name: "陳先生", amount: 250, status: "已付款", method: "信用卡" },
      { name: "林小姐", amount: 250, status: "已付款", method: "Apple Pay" },
      { name: "黃同學", amount: 250, status: "待付款", method: "—" },
    ],
  },
  basketball: {
    stats: { sessions: "3 場", fillRate: "72%", savedHours: "4hr" },
    defaultSlotPrice: 400,
    schedule: [
      { time: "週三 19:30", sport: "籃球", slots: "7/10", status: "報名中" },
      { time: "週六 15:00", sport: "籃球", slots: "10/10", status: "已滿團" },
      { time: "週日 09:00", sport: "籃球", slots: "5/10", status: "報名中" },
    ],
    payments: [
      { name: "阿杰", amount: 400, status: "已付款", method: "LINE Pay" },
      { name: "阿豪", amount: 400, status: "已付款", method: "信用卡" },
      { name: "小凱", amount: 400, status: "待付款", method: "—" },
    ],
  },
  other: {
    stats: { sessions: "3 場", fillRate: "70%", savedHours: "2hr" },
    defaultSlotPrice: 300,
    schedule: [
      { time: "週二 19:00", sport: "運動", slots: "6/10", status: "報名中" },
      { time: "週五 20:00", sport: "運動", slots: "10/10", status: "已滿團" },
      { time: "週日 10:00", sport: "運動", slots: "4/8", status: "報名中" },
    ],
    payments: [
      { name: "學員 A", amount: 300, status: "已付款", method: "信用卡" },
      { name: "學員 B", amount: 300, status: "已付款", method: "LINE Pay" },
      { name: "學員 C", amount: 300, status: "待付款", method: "—" },
    ],
  },
};

/** Personalize sport label in schedule rows with venue/host name context */
export function getDemoMockData(
  sport: DemoSport,
  displayName: string
): DemoMockData {
  const base = TEMPLATES[sport];
  const sportLabel = getSportLabel(sport);

  return {
    ...base,
    schedule: base.schedule.map((row) => ({
      ...row,
      sport: sport === "other" ? sportLabel : row.sport,
    })),
    payments: base.payments.map((p, i) => ({
      ...p,
      name: i === 0 ? `${displayName.slice(0, 2)}球友` : p.name,
    })),
  };
}
