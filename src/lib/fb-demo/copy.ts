import { PERSONA_LABEL } from "@/lib/ai-acquisition/labels";
import type { Sport } from "@/lib/ai-acquisition/types";
import type { CampaignCopy, CampaignInput } from "./types";

const SPORT_INTERESTS: Record<Sport, string[]> = {
  羽球: ["羽毛球", "運動健身", "團體運動"],
  桌球: ["桌球", "運動健身", "團體運動"],
  籃球: ["籃球", "運動健身", "團體運動"],
  匹克球: ["匹克球", "運動健身", "戶外活動"],
};

export function generateCampaignCopy(input: CampaignInput): CampaignCopy {
  const { persona, sport, city } = input;

  const copy = {
    player: {
      a: `${city}${sport}缺人？這週就有位子，留言「想打球」我們私訊你。`,
      b: `想打${sport}卻找不到同程度的球友？告訴我們你的時間和程度，AI 幫你配對${city}的球局。`,
      headline: `${city}${sport}球局，依你的程度配對`,
      primary: `不用在群組一則一則翻。回答 3 個問題，立刻收到適合你的${sport}球局。`,
      audience: { ageMin: 20, ageMax: 45, interests: SPORT_INTERESTS[sport] },
    },
    organizer: {
      a: `${sport}團主：臨時缺人、收費對帳、放鴿子，一次解決。留言「想了解」我們私訊你。`,
      b: `開團三分鐘，報名、收費、候補自動處理。${city}${sport}團主專屬試用。`,
      headline: `${sport}團主專用的報名與收費工具`,
      primary: `CrewPlay 幫你處理名單、對帳與候補，把時間還給打球。`,
      audience: { ageMin: 25, ageMax: 55, interests: [...SPORT_INTERESTS[sport], "社群經營"] },
    },
    venue: {
      a: `${sport}場館有空檔？讓球友自己來填。留言「合作」我們私訊你。`,
      b: `場地訂不滿？CrewPlay 把${city}的${sport}球友導到你的場館。`,
      headline: `${sport}場館空檔，智慧推播填滿`,
      primary: `空檔智慧推播加自動對帳，專為${PERSONA_LABEL.venue}設計。`,
      audience: { ageMin: 28, ageMax: 60, interests: ["小型企業經營", "體育場館", SPORT_INTERESTS[sport][0]] },
    },
  }[persona];

  return {
    postVariants: [
      { label: "A", text: copy.a },
      { label: "B", text: copy.b },
    ],
    ad: {
      headline: copy.headline,
      primaryText: copy.primary,
      callToAction: "傳送訊息",
      objective: "MESSAGES",
      audience: {
        ageMin: copy.audience.ageMin,
        ageMax: copy.audience.ageMax,
        locations: [city],
        interests: copy.audience.interests,
      },
      placements: ["Facebook 動態消息", "Facebook 社團動態", "Messenger 收件匣"],
    },
  };
}
