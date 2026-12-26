import type { Day, Level, Slot } from "@/lib/ai-acquisition/types";

/** One published team exactly as https://crewplay.tw/api/teams returns it (only the fields we use). */
export interface RawTeam {
  id: string;
  sheet_row: number;
  sport: string;
  arena_name: string;
  introduce: string;
  photo: string;
  region: string;
  location: string;
  fee_amount: number | null;
  fee_label: string;
  is_featured: boolean;
}

/** A time range the text states, with the weekdays it applies to. Times are minutes after midnight; `end` may pass 1440. */
export interface TimeBlock {
  days: Day[];
  start: number;
  end: number | null;
  /** The text gives no morning/evening marker and the hour could be either. */
  ambiguous: boolean;
}

export interface Schedule {
  days: Day[];
  blocks: TimeBlock[];
  slots: Slot[];
  daysLabel: string | null;
  timeLabel: string | null;
  /** A calendar date in the text ("6/15") without wording such as 每週: probably a one-off or an old post. */
  datedText: string | null;
  /** The original 時間 line. */
  raw: string | null;
}

export interface TeamLevel {
  /** Original wording, or null when the text does not state a usable level. */
  text: string | null;
  /** Coarse buckets used only for matching, never shown as a fact. */
  buckets: Level[];
  beginnerFriendly: boolean;
  noBeginners: boolean;
}

export interface TeamFee {
  /** Original wording. */
  label: string | null;
  /** Lowest and highest per-person price, only when the wording states it clearly. */
  min: number | null;
  max: number | null;
}

export interface Team {
  id: string;
  /** Other published entries with the same name, address, times and text. */
  duplicateIds: string[];
  order: number;
  sport: string;
  name: string;
  /** 台 spelling, e.g. 台南市. */
  city: string;
  district: string | null;
  address: string;
  /** City named in the address when it differs from the site's region. */
  addressCity: string | null;
  place: string | null;
  /** The 地點 line names a different city or district from the address. */
  placeConflict: boolean;
  introduce: string;
  photo: string | null;
  featured: boolean;
  schedule: Schedule;
  level: TeamLevel;
  fee: TeamFee;
}

/** What the team's own page on the site says about booking. */
export interface BookingInfo {
  next: { date: string; weekday: Day; start: string | null; end: string | null; label: string } | null;
  registered: number | null;
  capacity: number | null;
}

/** The only place that knows where teams come from. Swap the implementation if direct database access appears. */
export interface TeamSource {
  listTeams(signal: AbortSignal): Promise<RawTeam[]>;
  bookingInfo(id: string, signal: AbortSignal): Promise<BookingInfo>;
}
