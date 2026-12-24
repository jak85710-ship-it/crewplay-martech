import type { Persona, Sport } from "@/lib/ai-acquisition/types";

export const CITY_DEFAULT_DISTRICT: Record<string, string> = {
  新北市: "板橋",
  台北市: "大安",
  台中市: "西屯",
};

export interface CommenterTemplate {
  authorName: string;
  comment: (sport: Sport, city: string) => string;
  script: (sport: Sport, city: string, district: string | null) => string[];
}

const place = (city: string, district: string | null) => district ?? city;

export const COMMENTER_TEMPLATES: Record<Persona, CommenterTemplate[]> = {
  player: [
    {
      authorName: "林小宇",
      comment: (sport) => `請問這週還有${sport}的位子嗎？`,
      script: (sport, city, district) => [
        `你好，我想找${sport}球局`,
        `我住${place(city, district)}，週三晚上比較方便`,
        "中階，大概打了兩三年",
        "預算 200 元以內",
        "好，幫我保位",
      ],
    },
    {
      authorName: "Joyce Chen",
      comment: (sport) => `第一次打${sport}也可以參加嗎？`,
      script: (sport, city, district) => [
        `嗨，我是${sport}新手`,
        `在${place(city, district)}附近，週六下午有空`,
        "預算 150 元以內",
        "好啊",
      ],
    },
    {
      authorName: "陳大偉",
      comment: (sport, city) => `${city}有固定的${sport}球局嗎？`,
      script: (sport) => [
        `我想找${sport}球局`,
        "週五晚上，中階",
        "不太確定價格，會不會很貴？",
        "再想想，謝謝",
      ],
    },
    {
      authorName: "Amy W.",
      comment: () => "請不要再推播給我了",
      script: () => ["不要再傳訊息給我了"],
    },
  ],
  organizer: [
    {
      authorName: "阿凱團主",
      comment: (sport) => `我有一個${sport}團，臨時缺人很困擾，這個能幫上忙嗎？`,
      script: (sport, city) => [
        `我是${sport}團主，在${city}，每週臨時缺人又常有人放鴿子`,
        "收費對帳也很花時間",
        "好，想先看看 Demo",
      ],
    },
    {
      authorName: "Eric 主揪",
      comment: () => "收費可以自動對帳嗎？",
      script: (sport) => [
        `我是${sport}團主，每次收費對帳都很麻煩`,
        "排程也常常搞混",
        "可以，幫我安排",
      ],
    },
  ],
  venue: [
    {
      authorName: "李館長",
      comment: (sport) => `我們是${sport}場館，平日白天空檔很多，可以合作嗎？`,
      script: (sport, city) => [
        `我經營${city}的${sport}館，平日白天空檔很多，訂不滿`,
        "每個月對帳也很麻煩",
        "好，想了解怎麼上架",
      ],
    },
    {
      authorName: "王老闆",
      comment: () => "請問場館上架要收費嗎？",
      script: (sport, city) => [
        `我開的${sport}館在${city}`,
        "只是想先了解，還沒有要用",
        "不需要，謝謝",
      ],
    },
  ],
};
