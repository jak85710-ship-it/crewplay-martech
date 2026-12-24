import { PERSONA_LABEL } from "./labels";
import type { Persona, Sport } from "./types";

const SITE_URL =
  process.env.NEXT_PUBLIC_CREWPLAY_SITE_URL ?? "https://www.crewplay.tw";

export interface OutreachInput {
  sport: Sport;
  city: string;
  persona: Persona;
}

export interface OutreachDraft {
  channel: "fb_group" | "ig_reels" | "line_oa";
  channelLabel: string;
  bestTime: string;
  variants: { label: "A" | "B"; hook: string; body: string }[];
  trackedUrl: string;
}

function trackedUrl(channel: string, input: OutreachInput): string {
  const params = new URLSearchParams({
    utm_source: channel,
    utm_medium: "social",
    utm_campaign: "ai_acquisition_mvp",
    utm_content: `${input.sport}-${input.city}-${input.persona}`,
  });
  return `${SITE_URL}/?${params.toString()}`;
}

export function generateOutreach(input: OutreachInput): OutreachDraft[] {
  const { sport, city, persona } = input;
  const audience = PERSONA_LABEL[persona];

  const copy = {
    player: {
      a: `${city}${sport}缺人？今晚就能上場`,
      b: `找不到球友？${city}${sport}球局一鍵加入`,
      body: `用 CrewPlay 依你的程度、時間、預算配對${city}的${sport}球局，不用在群組裡一則一則翻。`,
    },
    organizer: {
      a: `${sport}團主：臨時缺人不用再慌`,
      b: `開團三分鐘，名單、收費、候補自動搞定`,
      body: `CrewPlay 幫${city}的${sport}團主處理報名、收費與候補，省下每週的重複訊息。`,
    },
    venue: {
      a: `${sport}場館空檔，讓球友自己來填`,
      b: `場地訂不滿？用數據找出可補的時段`,
      body: `CrewPlay 把${city}的${sport}球友導到你的場館，空檔智慧推播、自動對帳。`,
    },
  }[persona];

  const make = (
    channel: OutreachDraft["channel"],
    channelLabel: string,
    bestTime: string,
    suffix: string
  ): OutreachDraft => ({
    channel,
    channelLabel,
    bestTime,
    trackedUrl: trackedUrl(channel, input),
    variants: [
      { label: "A", hook: copy.a, body: `${copy.body}${suffix}` },
      { label: "B", hook: copy.b, body: `${copy.body}${suffix}` },
    ],
  });

  return [
    make("fb_group", "Facebook 社團", `${audience}活躍時段：平日 21:00–22:30`, "\n（社團貼文請遵守版規，先向管理員報備）"),
    make("ig_reels", "Instagram Reels", "週末 11:00–13:00（模擬 AAR 觸及最佳時段）", "\n建議搭配 15 秒場館現場片段。"),
    make("line_oa", "LINE 官方帳號", "週三 20:00（模擬開信率最高）", "\n點選下方選單即可填寫偏好。"),
  ];
}
