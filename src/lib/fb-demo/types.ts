import type {
  ExtractionResult,
  IntentScore,
  Persona,
  Profile,
  Recommendation,
  Sport,
} from "@/lib/ai-acquisition/types";

export interface CampaignInput {
  persona: Persona;
  sport: Sport;
  city: string;
  dailyBudget: number;
  durationDays: number;
}

export interface PostVariant {
  label: "A" | "B";
  text: string;
}

export interface AdCreative {
  headline: string;
  primaryText: string;
  callToAction: string;
  objective: "MESSAGES";
  audience: {
    ageMin: number;
    ageMax: number;
    locations: string[];
    interests: string[];
  };
  placements: string[];
}

export interface CampaignCopy {
  postVariants: PostVariant[];
  ad: AdCreative;
}

export interface PublishPostInput {
  pageId: string;
  message: string;
  campaign: CampaignInput;
  ad: AdCreative;
}

export interface PublishedPost {
  postId: string;
  adId: string;
  permalink: string;
  publishedAt: string;
  spend: number;
}

export interface PostInsights {
  postId: string;
  impressions: number;
  reach: number;
  clicks: number;
  reactions: number;
  comments: number;
  messagingConversations: number;
  spend: number;
}

export interface PostComment {
  commentId: string;
  authorId: string;
  authorName: string;
  text: string;
  script: string[];
}

export interface SendMessageInput {
  recipientId: string;
  text: string;
}

export interface SentMessage {
  messageId: string;
  sentAt: string;
  simulated: boolean;
}

export interface ReplyToCommentInput {
  commentId: string;
  text: string;
}

export type BotStage =
  | "qualifying"
  | "recommending"
  | "closing"
  | "waitlist"
  | "closed";

export type AskedField = "time" | "level" | "budget" | "pain";

export interface ChatMessage {
  role: "lead" | "bot";
  text: string;
  stage?: BotStage;
  asked?: AskedField;
  quickReplies?: string[];
  cta?: { label: string; url: string };
}

export interface BotContext {
  postId: string;
  persona: Persona;
  sport: Sport;
  city: string;
  leadName: string;
}

export type CriterionStatus = "pass" | "fail" | "unknown";

export interface Criterion {
  id: string;
  label: string;
  status: CriterionStatus;
  detail: string;
}

export type Verdict = "in_progress" | "sales_ready" | "nurture" | "disqualified";

export interface Qualification {
  verdict: Verdict;
  verdictLabel: string;
  criteria: Criterion[];
  intent: IntentScore;
  nextAction: string;
}

export interface BotTurn {
  reply: ChatMessage;
  profile: Profile;
  extraction: ExtractionResult;
  recommendations: Recommendation[];
  qualification: Qualification;
}

export type ConversionEventType = "click" | "trial" | "paid";

export interface PublishResponse {
  provider: "mock" | "graph-api";
  campaign: CampaignInput;
  ad: AdCreative;
  post: PublishedPost;
  insights: PostInsights;
  comments: (PostComment & { aiReply: string })[];
}

export interface MessengerResponse extends BotTurn {
  delivery: SentMessage;
}
