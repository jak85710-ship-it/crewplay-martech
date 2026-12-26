export type Sport = "羽球" | "匹克球" | "排球" | "桌球" | "籃球" | "棒球" | "玉米洞" | "場館";
export type Level = "beginner" | "intermediate" | "advanced";
export type Slot = "morning" | "afternoon" | "evening";
export type Day = "週一" | "週二" | "週三" | "週四" | "週五" | "週六" | "週日";

/** Mirrors the web app's /api/mobile/v1 contract (src/lib/mobile/*). */
export interface Session {
  id: string;
  venue: string;
  sport: Sport;
  city: string;
  district: string;
  photoUrl: string | null;
  address: string;
  /** Null here and below means the organiser's text does not say. */
  daysLabel: string | null;
  hoursLabel: string | null;
  levelText: string | null;
  beginnerFriendly: boolean;
  feeLabel: string | null;
  /** Calendar date found in the text without wording such as 每週, so the team may be over. */
  datedText: string | null;
  match: { score: number; reasons: string[] } | null;
}

export interface SessionDetail extends Session {
  /** The organiser's own text, unchanged. */
  introduce: string;
  mapsUrl: string;
  bookingUrl: string;
  booking: {
    /** The next slot shown on the official site, never worked out from the text. */
    next: { label: string } | null;
    registered: number | null;
    capacity: number | null;
    /** False when the official page could not be read just now. */
    available: boolean;
  };
  warnings: string[];
}

export interface FilterOption {
  name: string;
  count: number;
}

export interface SessionPage {
  sessions: Session[];
  total: number;
  /** Teams left out by the day filter because their text states no weekday. */
  unknownDay: number;
  facets: { sports: FilterOption[]; cities: FilterOption[] };
  updatedAt: string;
  /** True when the official site cannot be reached and this is the last list read from it. */
  stale: boolean;
}

export interface Recommendation {
  id: string;
  title: string;
  /** Where the team is not what was asked for, or does not say. */
  differs: string[];
  sport: Sport;
  photoUrl: string | null;
  when: string;
  place: string;
  feeLabel: string | null;
  nextDate: string | null;
  /** The official next slot disagrees with the organiser's text. */
  nextConflict: boolean;
  datedText: string | null;
}

export interface AssistantReply {
  reply: string;
  recommendations: Recommendation[];
  quickReplies: string[];
  /** A page on the official site that goes with the answer. */
  link: { label: string; url: string } | null;
  /** The team the answer is about; sent back so follow-up questions keep their subject. */
  focusId: string | null;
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

/** A sign-up saved on the phone by build 1.0.0. Read-only: sign-ups now happen on the official site. */
export interface Registration {
  id: string;
  createdAt: string;
  session: {
    id: string;
    venue: string;
    sport: string;
    city: string;
    district: string;
    day: string;
    timeLabel: string;
    price: number | string;
    level: string;
  };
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
