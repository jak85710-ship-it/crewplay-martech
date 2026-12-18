# CrewPlay AI 獲客系統（實驗版 MVP）

在現有 Next.js 後台新增 `/acquisition` 頁面，示範從觸達到留存的 AI 獲客流程。

**所有外部平台（Facebook、Instagram、LINE）與漏斗、會員數據皆為模擬資料，不會呼叫任何真實平台 API，也不需要任何金鑰。**
AI 部分是離線可跑的規則式模擬引擎（`mock-rules-v1`），用來驗證流程與資料結構，之後可逐段換成 LLM 或訓練模型。

## 啟動

```bash
npm install
npm run dev
```

開啟 <http://localhost:3000/acquisition>（側邊欄「AI 獲客」）。
未設定 Supabase 時不需登入；已設定 Supabase 時需先登入後台。

## 測試

先啟動 `npm run dev`，另開終端機：

```bash
npm run ai:smoke                         # 預設測 http://localhost:3000
BASE_URL=http://localhost:3001 npm run ai:smoke
```

腳本會對 `POST /api/ai-acquisition/run` 送出球友、團主、場館、資訊不足四種輸入並驗證結果，另外驗證空白輸入會回 400。

手動 API 範例：

```bash
curl -X POST localhost:3000/api/ai-acquisition/run \
  -H 'content-type: application/json' \
  -d '{"text":"我住板橋，週三晚上想找中階羽球局，預算 200 元以內","contact":"LINE: demo"}'
```

## 頁面可以做什麼

| 階段 | 範圍 | 說明 |
|---|---|---|
| ① 觸達 | 輕量 | 依運動、地區、對象產生 FB 社團／IG／LINE 草稿與 A/B 文案，連結帶 UTM。只產生草稿。 |
| ② 興趣捕捉 | 核心 | 輸入自然語言，抽取身分、運動、程度、地區、時段、預算、痛點，缺漏時補問，並計算 0–100 意圖分數。 |
| ③ 個人化推薦 | 核心 | 球友：對模擬球局加權評分，輸出 Top 3 與理由。團主／場館：依痛點推薦功能方案。 |
| ④ 自動跟進 | 核心 | 產生 D0／D+1／D+3／D+7（B2B 為 D0／D+2／D+5）LINE 訊息草稿，可「模擬發送」；B2B 與高意圖首則標示需真人審核。 |
| ⑤ 轉換追蹤 | 輕量 | 模擬各管道漏斗與單客成本；演示頁的「模擬用戶回覆／試用／付費」會即時加進漏斗與管道排名。 |
| ⑥ 留存經營 | 輕量 | 對模擬會員計算流失風險、分群，並產生喚醒或回饋訊息。 |

頁面上方的流程卡片列出各階段的 AI 角色、關鍵技術、優先級（P0／P1／P2）與下一步。

## 檔案結構

```
src/
├─ app/
│  ├─ (dashboard)/acquisition/page.tsx      頁面入口
│  └─ api/ai-acquisition/run/route.ts       核心流程 API（②③④）
├─ components/acquisition/
│  ├─ AcquisitionPageClient.tsx             頁面組合與共用狀態（來源管道、演示事件）
│  ├─ StageOverview.tsx                     六階段流程說明
│  ├─ OutreachPanel.tsx                     ① 內容草稿
│  ├─ CoreDemo.tsx                          ②③④ 核心演示
│  ├─ FunnelPanel.tsx                       ⑤ 漏斗與管道歸因
│  └─ RetentionPanel.tsx                    ⑥ 留存
└─ lib/ai-acquisition/
   ├─ types.ts / labels.ts / stages.ts      型別、標籤、階段定義
   ├─ mock-data.ts                          模擬球局、管道數據、會員
   ├─ extract-profile.ts                    偏好抽取（NLP 規則式）
   ├─ intent-score.ts                       意圖評分
   ├─ recommend.ts                          推薦與理由
   ├─ follow-up.ts                          跟進訊息序列
   ├─ outreach.ts                           觸達內容草稿
   ├─ funnel.ts                             漏斗與歸因計算
   ├─ retention.ts                          流失風險與喚醒訊息
   └─ run-pipeline.ts                       串接 ②③④
scripts/ai-acquisition-smoke.mjs            API 驗證腳本
```

## 之後替換成真實能力的位置

- `extract-profile.ts`：改為 LLM 結構化輸出。
- `recommend.ts` 與 `mock-data.ts`：改讀真實球局庫存，加入向量檢索。
- `follow-up.ts`：以 LLM 生成並串接 LINE Messaging API（保留人工審核閘門）。
- `funnel.ts`：改讀現有 QR 掃描與 CRM 名單。

目前流程尚未寫入 CRM 或 Supabase，頁面重新整理後演示狀態會重置。
