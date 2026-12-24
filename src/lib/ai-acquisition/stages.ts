export type StageScope = "core" | "lite";

export interface Stage {
  order: number;
  id: string;
  name: string;
  aiRole: string;
  techniques: string[];
  priority: "P0" | "P1" | "P2";
  scope: StageScope;
  mvpImplementation: string;
  futureWork: string;
}

export const STAGES: Stage[] = [
  {
    order: 1,
    id: "reach",
    name: "潛在用戶觸達",
    aiRole: "內容生成助手：依運動、地區、對象產生各管道貼文草稿與 A/B 文案，並建議發文時段。",
    techniques: ["LLM 文案生成", "提示詞模板", "A/B 變體", "UTM 歸因連結"],
    priority: "P2",
    scope: "lite",
    mvpImplementation: "規則模板產生 FB 社團、IG、LINE 草稿與 UTM 連結，不實際發文。",
    futureWork: "串接 LLM、依 AAR 成效自動調整主題與時段。",
  },
  {
    order: 2,
    id: "capture",
    name: "興趣捕捉",
    aiRole: "對話式需求收集：把自由文字轉成結構化偏好，並對名單做意圖評分、補問缺漏資訊。",
    techniques: ["NLP 實體抽取", "意圖分類", "潛在客戶評分", "槽位補問"],
    priority: "P0",
    scope: "core",
    mvpImplementation: "中文規則式抽取（運動、程度、地區、時段、預算、痛點）加 0–100 意圖評分。",
    futureWork: "改用 LLM 結構化輸出，評分改為依轉換資料訓練的模型。",
  },
  {
    order: 3,
    id: "recommend",
    name: "個人化推薦",
    aiRole: "推薦引擎：配對場館與球局（球友）或功能方案（團主、場館），並產生可解釋的推薦理由。",
    techniques: ["內容式過濾", "加權匹配評分", "可解釋推薦", "（規劃）向量檢索"],
    priority: "P0",
    scope: "core",
    mvpImplementation: "對模擬球局資料做運動、地區、時段、程度、預算加權評分，輸出 Top 3 與理由。",
    futureWork: "加入協同過濾與 embedding 檢索，納入真實球局庫存。",
  },
  {
    order: 4,
    id: "follow-up",
    name: "自動跟進",
    aiRole: "訊息生成與排程：依偏好、階段與回覆狀況產生跟進序列，高價值名單交由真人審核。",
    techniques: ["事件／時間觸發規則", "個人化訊息生成", "人工審核閘門"],
    priority: "P0",
    scope: "core",
    mvpImplementation: "產生 D0／D+1／D+3／D+7 的 LINE 訊息草稿（模擬發送），B2B 另有 Demo 與試用序列。",
    futureWork: "接上 LINE Messaging API、依回覆內容動態調整下一步。",
  },
  {
    order: 5,
    id: "attribution",
    name: "轉換追蹤",
    aiRole: "歸因分析：串起管道到付費的漏斗，找出轉換最好的管道並計算獲客成本。",
    techniques: ["UTM／ref 歸因", "漏斗分析", "管道 CAC", "（規劃）LLM 週報洞察"],
    priority: "P1",
    scope: "lite",
    mvpImplementation: "模擬各管道漏斗數據，示範事件會即時加進漏斗與管道排名。",
    futureWork: "串接現有 QR 掃描與 CRM 名單，自動產生週報洞察。",
  },
  {
    order: 6,
    id: "retention",
    name: "留存經營",
    aiRole: "流失預警與喚醒：偵測低活躍與未啟用試用的用戶，產生個人化喚醒或回饋訊息。",
    techniques: ["活躍度分群（RFM 概念）", "流失風險評分", "事件觸發", "個人化喚醒文案"],
    priority: "P2",
    scope: "lite",
    mvpImplementation: "對模擬會員計算流失風險分數、分群，並產生對應喚醒訊息。",
    futureWork: "以真實活動紀錄訓練流失模型，回饋結果到推薦與內容。",
  },
];
