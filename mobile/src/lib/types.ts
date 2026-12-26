export type Sport = "羽球" | "桌球" | "籃球" | "匹克球";
export type Level = "beginner" | "intermediate" | "advanced";
export type Slot = "morning" | "afternoon" | "evening";
export type Day = "週一" | "週二" | "週三" | "週四" | "週五" | "週六" | "週日";

/** Mirrors the web app's /api/mobile/v1 contract (src/lib/mobile/*). */
export interface Session {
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
  /** Path of a photo on the server (use `photoUrl`), or null. */
  photo: string | null;
  match: { score: number; reasons: string[] } | null;
}

export interface Recommendation {
  kind: "session" | "feature";
  id: string;
  title: string;
  subtitle: string;
  score: number;
  reasons: string[];
  spotsLeft?: number;
}

export interface AssistantReply {
  reply: string;
  recommendations: Recommendation[];
  nextQuestion: string | null;
  quickReplies: string[];
  intentScore: number;
  webUrl: string | null;
}

export interface Meta {
  apiVersion: number;
  minAppVersion: string;
  webUrl: string;
  lineOaUrl: string | null;
  /** "line" when a LINE Login channel is configured, "mock" for the local test mode, null when off. */
  lineLogin: "line" | "mock" | null;
  /** Channel for LINE's native SDK. Null without a real channel, and missing on older servers. */
  lineChannelId?: string | null;
}

export interface UserProfile {
  name: string;
  contact: string;
  sport: Sport;
  city: string;
  level: Level;
  days: Day[];
  slots: Slot[];
  budgetMax: number | null;
}

export interface Registration {
  id: string;
  status: "confirmed";
  createdAt: string;
  session: Pick<
    Session,
    "id" | "venue" | "host" | "sport" | "city" | "district" | "day" | "timeLabel" | "price" | "level"
  >;
}

export interface Account {
  id: string;
  email: string | null;
  name: string;
  lineLinked: boolean;
  appleLinked: boolean;
  hasPassword: boolean;
}

export interface AuthResult {
  token: string;
  account: Account;
  profile: UserProfile | null;
}
