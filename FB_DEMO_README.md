# Facebook 獲客演示（MVP）

`/fb-demo`（側邊欄「FB 獲客演示」）可在瀏覽器中走完一輪：
**FB 貼文／廣告觸達 → 留言與 Messenger 自動對話 → 資格篩選 → 點擊、試用、付費成交的轉換追蹤。**

**全程模擬：不連線 Facebook、Instagram 或 Google，不需要任何金鑰。** 貼文、廣告成效、留言、訊息送出都由 mock provider 產生；對話與資格判斷使用離線規則式引擎。

## 啟動

```bash
npm install
npm run dev
```

開啟 <http://localhost:3000/fb-demo>。（已設定 Supabase 時需先登入後台。）

## 如何演示

1. **① 觸達：** 選對象、運動、地區、預算，按「AI 產生貼文與廣告」。選一版貼文，按「模擬發布貼文與廣告」。畫面會顯示模擬成效（曝光、點擊、留言、對話數）以及幾則模擬留言，每則都有 AI 公開回覆。
2. **② AI 對話：** 在任一留言按「開啟 Messenger 對話」。AI 會補問時段、程度、預算（B2B 則問痛點），再推薦球局或功能。你可以點快捷回覆、自己輸入，或按「送出腳本下一句」自動走完。同意保位或 Demo 後 AI 會送出帶 UTM 的連結。
3. **③ 資格篩選：** 顯示判定（合格／培養／不合格／進行中）、各項標準通過狀態、意圖分數與建議下一步。
4. **④ 轉換追蹤：** 依序按「點擊報名連結 → 開通試用 → 付費成交」，漏斗、單次點擊成本、單筆對話成本、CAC、營收與 ROAS 會即時更新。

各留言的腳本結果不同，可以逐一試：

| 對象 | 留言者 | 結果 |
|---|---|---|
| 球友 | 林小宇、Joyce Chen | 合格 |
| 球友 | 陳大偉（猶豫價格） | 培養 |
| 球友 | Amy W.（要求停止通知） | 不合格 |
| 團主 | 阿凱團主、Eric 主揪 | 合格 |
| 場館 | 李館長 | 合格 |
| 場館 | 王老闆（只想了解） | 培養 |

## 測試

先啟動 `npm run dev`，另開終端機：

```bash
npm run fb:smoke      # 完整跑過 3 種對象、所有留言腳本與錯誤輸入（共 21 項）
npm run ai:smoke      # 先前的 AI 獲客 API 驗證
```

## 檔案結構

```
src/
├─ app/
│  ├─ (dashboard)/fb-demo/page.tsx           頁面入口
│  └─ api/fb-demo/
│     ├─ copy/route.ts                       AI 產生貼文與廣告文案
│     ├─ publish/route.ts                    發布、成效、留言、公開回覆（走 provider）
│     └─ messenger/route.ts                  Messenger 自動回覆（走 provider.sendMessage）
├─ components/fb-demo/
│  ├─ FbDemoClient.tsx                       步驟導覽與共用狀態
│  ├─ CampaignStep.tsx                       ① 貼文／廣告
│  ├─ ChatStep.tsx                           ② Messenger 對話
│  ├─ QualifyStep.tsx                        ③ 資格篩選
│  └─ ConvertStep.tsx                        ④ 轉換追蹤
└─ lib/fb-demo/
   ├─ provider.ts                            FacebookProvider 介面與 getFacebookProvider()
   ├─ mock-provider.ts                       模擬實作（可決定性、無網路）
   ├─ mock-data.ts                           模擬留言者與對話腳本
   ├─ copy.ts                                貼文與廣告素材產生
   ├─ bot.ts                                 對話引導引擎
   ├─ qualify.ts                             資格篩選
   ├─ funnel.ts                              漏斗與 ROAS 計算
   ├─ validate.ts                            API 輸入驗證
   └─ types.ts
scripts/fb-demo-smoke.mjs                    API 驗證腳本
```

## 之後換成真實 Facebook 的位置

所有與 Facebook 互動的地方都只經過 `FacebookProvider`（`src/lib/fb-demo/provider.ts`）：

| 方法 | 目前（mock） | 真實實作需要 |
|---|---|---|
| `publishPost` | 回傳假貼文與廣告 ID | Pages API 發文、Marketing API 建立廣告 |
| `getPostInsights` | 依預算推估數據 | Insights API |
| `listPostComments` | 依對象產生模擬留言 | 以 Webhook 接收留言事件 |
| `replyToComment` | 回傳模擬結果 | Comments API |
| `sendMessage` | 回傳模擬結果 | Messenger Platform Send API |

換成真實 provider 的步驟：新增 `graph-api-provider.ts` 實作介面，並在 `getFacebookProvider()` 依 `FB_PROVIDER` 回傳。其餘邏輯（對話引擎、資格篩選、漏斗）不需修改。

真實串接要注意：
- 需通過 Meta App Review，Page access token 只能放在伺服器端環境變數。
- Messenger 只能在使用者最後互動後 24 小時內主動回覆，超過需使用核准的訊息標籤，provider 要處理這類錯誤。
- 真實留言與訊息是 Webhook 推送，需要新增 webhook 路由與簽章驗證，並把對話歷史存進資料庫。目前 API 為無狀態，由瀏覽器傳送對話歷史。

## 限制

- 對話引擎是規則式模擬，不是語言模型；漏斗與營收數字為依預算推估的模擬值。
- 狀態只存在瀏覽器，重新整理後重置；尚未寫入 CRM 或 Supabase。
