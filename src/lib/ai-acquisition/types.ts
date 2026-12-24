export type Persona = "player" | "organizer" | "venue";
export type Sport = "羽球" | "桌球" | "籃球" | "匹克球";
export type Level = "beginner" | "intermediate" | "advanced";
export type Day = "週一" | "週二" | "週三" | "週四" | "週五" | "週六" | "週日";
export type Slot = "morning" | "afternoon" | "evening";
export type ChannelId =
  | "fb_group"
  | "ig_reels"
  | "line_oa"
  | "offline_qr"
  | "referral";

export interface Profile {
  persona: Persona;
  sport: Sport | null;
  level: Level | null;
  city: string | null;
  district: string | null;
  days: Day[];
  slots: Slot[];
  budgetMax: number | null;
  urgent: boolean;
  painPoints: string[];
}

export type ProfileField =
  | "persona"
  | "sport"
  | "level"
  | "location"
  | "time"
  | "budget"
  | "painPoints"
  | "urgent";

export interface ExtractionResult {
  profile: Profile;
  evidence: Partial<Record<ProfileField, string[]>>;
  missing: ProfileField[];
  nextQuestion: string | null;
}

export type IntentLabel = "hot" | "warm" | "cold";

export interface IntentScore {
  score: number;
  label: IntentLabel;
  reasons: string[];
  suggestedAction: string;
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

export interface FollowUpMessage {
  id: string;
  sendAtLabel: string;
  trigger: string;
  channel: string;
  body: string;
  needsHumanReview: boolean;
}

export interface PipelineInput {
  text: string;
  contact?: string;
}

export interface PipelineResult {
  extraction: ExtractionResult;
  intent: IntentScore;
  recommendations: Recommendation[];
  followUps: FollowUpMessage[];
  engine: "mock-rules-v1";
}

export type FunnelStep =
  | "reached"
  | "captured"
  | "recommended"
  | "replied"
  | "trial"
  | "paid";
