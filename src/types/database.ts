export type LeadStage =
  | "initial_contact"
  | "pain_point"
  | "trial"
  | "converted";

export type LeadSource =
  | "facebook"
  | "instagram"
  | "referral"
  | "offline"
  | "other";

export type SocialPlatform = "facebook" | "instagram" | "both";

export interface Tag {
  id: string;
  name: string;
  slug: string;
  color: string;
  created_at: string;
}

export interface Lead {
  id: string;
  name: string;
  contact: string | null;
  source: LeadSource;
  stage: LeadStage;
  notes: string | null;
  source_post_id: string | null;
  created_at: string;
  updated_at: string;
  stage_changed_at: string;
  tags?: Tag[];
}

export interface AarPost {
  id: string;
  title: string;
  platform: SocialPlatform;
  published_at: string;
  reach_target: number | null;
  reach_actual: number | null;
  leads_generated: number;
  aar_notes: string | null;
  post_url: string | null;
  created_at: string;
  updated_at: string;
}

export const LEAD_STAGES: {
  value: LeadStage;
  label: string;
  description: string;
}[] = [
  {
    value: "initial_contact",
    label: "初步接觸",
    description: "私訊回覆、建立初步聯繫",
  },
  {
    value: "pain_point",
    label: "痛點溝通",
    description: "了解場館/團主痛點與需求",
  },
  {
    value: "trial",
    label: "開通試用",
    description: "已開通 CrewPlay 試用帳號",
  },
  {
    value: "converted",
    label: "成功轉換",
    description: "正式付費或長期合作",
  },
];

export const LEAD_SOURCES: { value: LeadSource; label: string }[] = [
  { value: "facebook", label: "Facebook" },
  { value: "instagram", label: "Instagram" },
  { value: "referral", label: "轉介紹" },
  { value: "offline", label: "線下" },
  { value: "other", label: "其他" },
];

export const SOCIAL_PLATFORMS: { value: SocialPlatform; label: string }[] = [
  { value: "facebook", label: "Facebook" },
  { value: "instagram", label: "Instagram" },
  { value: "both", label: "FB + IG" },
];
