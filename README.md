# CrewPlay MarTech Ops

CrewPlay 內部行銷營運輔助系統 (MVP)，協助 FB/IG 社群行銷、轉換追蹤與業務開發。

## 模組

| 模組 | 功能 | 狀態 |
|------|------|------|
| **M1** | AAR 社群行銷 & CRM 看板（CRUD + 拖曳 Kanban + AAR 關聯） | ✅ |
| **M2** | B2B Demo 沙盒 + ROI 計算機（依運動類型動態資料） | ✅ |
| **M3** | 線下 QR Code 追蹤 + UTM 參數 + PNG 下載 | ✅ |
| **Mobile** | 球友手機 App（Expo），見 [`mobile/README.md`](mobile/README.md)；揪團來自 CrewPlay 官網，報名也在官網完成 | ✅ |
| **Auth** | Supabase Email 登入（設定 Supabase 後自動啟用） | ✅ |

## Supabase 連線後必做

1. **執行 migrations**（Supabase Dashboard → SQL Editor，依序貼上執行）：
   - `001_module1_crm_aar.sql`
   - `002_module2_demo.sql`
   - `003_module3_qr.sql`
   - `004_demo_sport_auth.sql`
   - `005_app_settings.sql` ← 提醒門檻、週報推送紀錄持久化
   - `006`～`009`：App 帳號，見 [`mobile/README.md`](mobile/README.md)
   - `010_staff_only_access.sql` ← 後台資料只開放給管理員，請先完成第 2 步再執行

2. **建立管理員**（後台權限）：Authentication → Users → Add user，再到 SQL Editor 把該帳號設為管理員，之後要重新登入：
   ```sql
   UPDATE auth.users SET raw_app_meta_data = coalesce(raw_app_meta_data, '{}') || '{"role":"staff"}'
   WHERE email = '管理員的 Email';
   ```
   沒有 `staff` 角色的帳號無法進入後台，也讀不到資料。另外請到 Authentication → Sign In / Providers 關閉「Allow new users to sign up」。

3. **設定 Auth URL**：Authentication → URL Configuration
   - Site URL：你的 Netlify 網域（例如 `https://crewplay-martech.netlify.app`）
   - Redirect URLs：同上 + `http://localhost:3000/**`（本機開發）

4. **環境變數**（Netlify 或 `.env.local`）：
   ```
   NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
   SUPABASE_SERVICE_ROLE_KEY=eyJ...   # 只放伺服器；公開的 Demo 頁、QR 追蹤與 App 帳號需要
   ```

5. 首頁會顯示 **Supabase 已連線** 綠色提示即代表成功。

## 快速開始

```bash
npm install
cp .env.local.example .env.local   # 可選
npm run dev
```

未設定 Supabase 時：本地模式，資料存於 `.data/store.json`，無需登入。

設定 Supabase 後：內部後台需登入；公開 Demo 頁與 QR 追蹤 API 仍可直接存取。

## Supabase 設定

1. 建立 Supabase 專案
2. 依序執行 migrations（001 → 010）
3. Authentication → Users 建立管理員帳號，並設為 `staff`（見上方「建立管理員」）
4. 填入 `.env.local`

## 路由

| 路徑 | 說明 | 需登入 |
|------|------|--------|
| `/login` | 登入頁 | — |
| `/` | 總覽 | ✅（有 Supabase 時） |
| `/crm` | 名單漏斗 | ✅ |
| `/aar` | AAR 貼文 | ✅ |
| `/demo` | Demo 管理 | ✅ |
| `/demo/[slug]` | 公開 Demo（依運動類型） | — |
| `/qr` | QR 管理 + 掃描趨勢圖 | ✅ |
| `/api/qr/[code]` | 掃描追蹤 + UTM | — |

## 資料匯出

- `/crm` → **匯出 CSV**：名單、標籤、階段、AAR 關聯（Excel UTF-8 相容）
- `/aar` → **匯出 CSV**：貼文成效紀錄

## CRM 篩選

`/crm` 支援：
- **標籤分眾** — 點擊標籤篩選，再點取消
- **Pipeline 階段** — 快速篩選漏斗階段
- **搜尋** — 姓名、聯絡方式、備註
- 匯出 CSV 會依**目前篩選結果**匯出

## AAR 轉換對比

`/aar` 與首頁提供 **AAR 紀錄 vs CRM 關聯名單** 對比圖。

## AAR 觸及率趨勢

`/aar` 提供依發布日期的觸及率柱狀圖（目標 vs 實際），首頁顯示精簡版。

## 每週營運摘要

首頁提供 **一鍵複製週報**（CRM / AAR / QR 數據 + 待追蹤名單），可直接貼到 LINE、Email 或 Notion。

設定 `LINE_NOTIFY_TOKEN` 後，可 **一鍵推送週報至 LINE Notify** 群組。

## 名單停留提醒

超過以下天數未推進階段會標示 ⚠️（可在 `/crm` → **提醒門檻** 自訂）：

- 初步接觸：3 天（預設）
- 痛點溝通：7 天
- 開通試用：14 天

也可透過環境變數覆寫：`STALE_THRESHOLD_INITIAL_CONTACT` 等。

首頁與 `/crm` 顯示待追蹤名單；Kanban 卡片會以琥珀色邊框標示。

## 標籤管理

`/crm` → **管理標籤**：新增、編輯名稱/顏色、刪除標籤（會自動從名單移除該標籤）。

## QR 掃描趨勢

`/qr` 頁面提供 7 / 14 / 30 天柱狀趨勢圖，可依場館篩選，並顯示場館掃描分佈。

## Demo 運動類型

建立 Demo 時可選：羽球、桌球、籃球、其他。公開 Demo 頁會展示對應的排程、收費與 ROI 預設值。

## QR UTM 參數

- `utm_source=offline_qr`
- `utm_medium=venue_standee`
- `utm_campaign=b2b2c_launch`
- `utm_content={場館名稱}`
- `ref={qr_code}`

## 品牌視覺

主色對齊 CrewPlay 官方 logo：

- 深藍 `#163356` · 天藍 `#00aeef`
- Logo：`public/brand/logo.png`

## 官網揪團資料（手機 App 用）

App 的揪團列表、詳情與 AI 助理都讀官網的公開資料，不再使用示範球局（後台的 AI 獲客示範仍使用示範資料）。

- 來源是 `GET https://crewplay.tw/api/teams`，只由伺服器呼叫。程式在 `src/lib/crewplay/`，`TeamSource` 是唯一的資料來源介面，之後若能直接讀官網資料庫，只要換掉 `source.ts`。
- 記憶體快取 10 分鐘。每次成功讀取會保存一份「最後一次正常的清單」：Netlify 上存在 Netlify Blobs（store `crewplay-teams`），本機存在 `.data/crewplay-teams.json`。官網讀不到時使用這一份；完全沒有資料時 API 回 503，不會改用示範資料。
- 若官網突然只回傳不到六成的揪團，會先沿用舊清單，持續一小時才接受。
- 官網的「下一場次」只在開啟詳情時讀取該團頁面（快取 10 分鐘）。讀不到就不顯示，不會自行推算。
- 不需要 migration、首次匯入或排程。
- `npm run crewplay:report` 會列出各運動與縣市的數量、重複與看起來過期或矛盾的揪團；加上 `-- --pages` 會逐頁比對官網的下一場次（約 5 分鐘）。

### AI 助理

預設是規則版，不需要任何金鑰。設定 `ASSISTANT_LLM_API_KEY`（OpenAI）後，已登入的使用者會由模型改寫回答；模型只能從我們查到的揪團中選，任何錯誤、逾時或寫出資料裡沒有的數字，都會改用規則版的回答。姓名、Email、電話與帳號不會送出。每人每分鐘 8 次、每天 100 次；這個限制存在記憶體，多台伺服器不會合併計算，所以請另外在 OpenAI 後台設定每月用量上限。

啟用後要重新部署，隱私權政策頁才會顯示 OpenAI 的說明。

## 測試

```bash
npm test                 # 解析、快取與 AI 助理
npm run mobile:smoke     # 手機 API（需先 npm run dev，會讀取官網的公開資料）
```

## 部署到 Netlify

### 方式 A：Netlify CLI（最快）

```bash
cd crewplay-martech
npm install
npm run build

# 首次需登入
npx netlify-cli login
npx netlify-cli init          # 建立新站點並連結
npx netlify-cli deploy --prod --build
```

### 方式 B：Git 連動（建議長期使用）

1. 將專案 push 至 GitHub / GitLab / Bitbucket
2. 登入 [Netlify](https://app.netlify.com) → **Add new site** → **Import an existing project**
3. 選擇 repo，Build settings 會自動讀取 `netlify.toml`：
   - Build command: `npm run build`
   - Plugin: `@netlify/plugin-nextjs`
4. **Site settings → Environment variables** 填入：
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `NEXT_PUBLIC_CREWPLAY_SITE_URL`
   - `NEXT_PUBLIC_LINE_OA_URL`
   - `LINE_NOTIFY_TOKEN`（選填，週報推送）
5. Deploy 完成後，在 Supabase 執行 migrations（001 → 010）
6. Supabase → Authentication → URL Configuration → 加入 Netlify 網域（`https://你的站名.netlify.app`）

**重要：** Netlify 為 serverless 環境，**必須使用 Supabase** 才能持久化 CRM / AAR / QR 資料。本地 `.data/store.json` 在 Netlify 上無法保留。

## LINE Notify 設定

1. 前往 [LINE Notify](https://notify-bot.line.me/) 登入
2. 產生 Token，選擇要接收週報的群組或個人
3. 填入 `.env.local` 或 Netlify **Environment variables** → `LINE_NOTIFY_TOKEN`
4. 首頁「每週營運摘要」→ **推送 LINE**

## 定時自動週報（Netlify Scheduled Function）

`netlify/functions/weekly-report.mts` 已設定：

| 項目 | 值 |
|------|-----|
| 函式 | `weekly-report` |
| 排程 | 每週一 09:00（台灣時間） |

**必要環境變數：** `LINE_NOTIFY_TOKEN`

也可手動觸發 API（需 `CRON_SECRET`）：

```bash
curl -H "Authorization: Bearer 你的CRON_SECRET" https://你的網域/api/cron/weekly-report
```

成功後，首頁「每週營運摘要」會顯示 **上次成功推送** 時間與來源（手動 / 定時任務）。
