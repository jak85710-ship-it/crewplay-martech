import { myBookingsUrl, SITE_ORIGIN } from "@/lib/crewplay/source";

/** Facts from crewplay.tw/terms (last updated there 2026-07-01), /refund and the booking pages. */
export interface Faq {
  id: string;
  pattern: RegExp;
  answer: string;
  link?: { label: string; url: string };
  quickReplies?: string[];
}

const SUPPORT = "crew.matchplay@gmail.com";

export const FAQS: Faq[] = [
  {
    id: "cancel",
    pattern: /取消|退出|不能去了|臨時有事|改期|更改(?:報名|時間)/,
    answer:
      "取消要到 CrewPlay 官網的「我的預約」操作，App 不能代為取消。取消已報名的揪團會扣 20 分信用分，信用分每 7 天自動回補 10 分。能不能退團費，要看各團主公告的規則。",
    link: { label: "開啟官網我的預約", url: myBookingsUrl() },
    quickReplies: ["信用分是什麼？", "團費怎麼付？"],
  },
  {
    id: "refund",
    pattern: /退費|退款|退錢/,
    answer: `揪團的團費由團主和球友自行約定，退改依各團主公告處理，平台不代收也不介入。團主開團或場館刊登的平台費用，才是寄信到 ${SUPPORT}、附上訂單編號申請。`,
    link: { label: "查看官網退款規則", url: `${SITE_ORIGIN}/refund` },
    quickReplies: ["怎麼取消？", "團費怎麼付？"],
  },
  {
    id: "payment",
    pattern: /付款|付費|付錢|怎麼付|繳費|怎麼繳|刷卡|轉帳|匯款|line\s*pay|線上付|先付|現場付|現場繳/i,
    answer: "團費請依揪團說明直接交給團主，通常是現場付，CrewPlay 平台不代收團費。付款方式（現金或轉帳）以各團說明或團主告知為準。",
    link: { label: "查看官網服務條款", url: `${SITE_ORIGIN}/terms` },
    quickReplies: ["怎麼報名？", "怎麼取消？"],
  },
  {
    id: "credit",
    pattern: /信用分|信用積分|扣分/,
    answer: "信用分是官網的出席紀錄：取消已報名的揪團扣 20 分，每 7 天自動回補 10 分。使用 1V1 匹配需要 40 分以上。",
    link: { label: "查看官網服務條款", url: `${SITE_ORIGIN}/terms` },
    quickReplies: ["怎麼取消？", "怎麼報名？"],
  },
  {
    id: "duel",
    pattern: /1\s*v\s*s?\s*1|一對一|盲盒|單挑/i,
    answer: "1V1 是官網上的對戰匹配，要先完成實名認證，而且信用分在 40 分以上。這個 App 目前只提供揪團查詢，1V1 請到官網使用。",
    link: { label: "前往官網", url: SITE_ORIGIN },
    quickReplies: ["信用分是什麼？", "幫我找揪團"],
  },
  {
    id: "howto",
    pattern: /(?:怎麼|如何|怎樣|要怎|哪裡|在哪).{0,4}(?:報名|預約|參加|加入)|(?:報名|預約)(?:流程|方式|步驟|規則)|最快.{0,6}(?:哪天|什麼時候|何時)|(?:今天|明天).{0,4}(?:可以|能).{0,2}(?:報名|預約)|提前多久|多久前/,
    answer:
      "找到想參加的揪團後，點「前往官網預約」，會打開 CrewPlay 官網那一團的預約頁。官網要用自己的 LINE 或 Email 登入，和 App 的登入是分開的，結果也以官網顯示的為準。官網只開放至少 7 天後的場次，團費到現場交給團主。",
    quickReplies: ["幫我找揪團", "怎麼取消？", "團費怎麼付？"],
  },
  {
    id: "mine",
    pattern: /我(?:的|有沒有|報了|已經).{0,4}(?:報名|預約|訂單|場次)|我(?:有)?(?:報名|預約)(?:了|的|過).{0,8}(?:看|查|哪|嗎|沒)|(?:查|看).{0,4}(?:預約|報名)(?:紀錄|狀態|結果)/,
    answer: "官網的報名紀錄在「我的預約」，要用你在官網的帳號登入才看得到。App 不會讀取官網的報名資料。",
    link: { label: "開啟官網我的預約", url: myBookingsUrl() },
    quickReplies: ["怎麼取消？", "幫我找揪團"],
  },
  {
    id: "support",
    pattern: /客服|真人|聯絡你們|聯絡平台|檢舉|投訴|申訴/,
    answer: `平台客服信箱是 ${SUPPORT}。單一揪團的問題（場地、人數、臨時變動）請直接問團主會比較快。`,
    quickReplies: ["怎麼取消？", "幫我找揪團"],
  },
  {
    id: "host",
    pattern: /(?:我|想|要|怎麼|如何).{0,4}(?:開團|當團主|揪人|刊登|上架)|我(?:是|有).{0,6}(?:團主|球團|球館|場館|場地)|常常缺人/,
    answer: `這個 App 是給球友找揪團用的。要開團或刊登場地，請到 CrewPlay 官網 ${SITE_ORIGIN.replace("https://", "")} 的「我要開團」。如果你也想找地方打球，告訴我運動、地區和時段就可以。`,
    quickReplies: ["羽球", "匹克球", "排球"],
  },
  {
    id: "source",
    pattern: /資料.{0,4}(?:哪|來源|真的|正確|更新)|(?:是|都是)真的嗎|多久更新/,
    answer: "這裡的揪團都來自 CrewPlay 官網公開的揪團清單，約每 10 分鐘更新一次。有些介紹是團主較早寫的，日期或時段可能過時，出發前請先向團主確認。",
    quickReplies: ["有哪些運動？", "幫我找揪團"],
  },
];
