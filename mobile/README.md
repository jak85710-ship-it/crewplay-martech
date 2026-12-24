# CrewPlay 手機 App

給球友使用的 CrewPlay App（Expo／React Native，iOS、Android、Web 共用同一份程式碼），後端直接使用上層資料夾的網頁版（Next.js）。

## 功能

| 畫面 | 說明 |
|---|---|
| 首次設定 | 暱稱、聯絡方式、運動、地區、程度、方便的日子與時段、預算。之後可在「我的」重新編輯。 |
| 探索球局 | 依偏好排序並顯示匹配分數，可依運動、星期、關鍵字篩選，下拉重新整理。 |
| 球局詳情 | 時間、地點、費用、名額與推薦理由，直接報名。 |
| AI 助理 | 用一句話描述需求，助理追問缺少的條件並推薦球局；團主與場館會導向網頁版。 |
| 我的球局 | 已報名的球局。 |
| 我的 | 偏好、開啟網頁版與 LINE、伺服器連線測試、清除本機資料。 |

## 與網頁版的串接

App 只呼叫網頁版的 `/api/mobile/v1/*`（程式在上層的 `src/app/api/mobile/` 與 `src/lib/mobile/`）：

| 端點 | 用途 |
|---|---|
| `GET /meta` | 網頁版與 LINE 連結、選項、版本資訊 |
| `GET /sessions` | 球局列表，支援 `sport`、`city`、`day`、`q`，以及 `pSport`、`pCity`、`pLevel`、`pDays`、`pSlots`、`pBudget` 偏好排序 |
| `GET /sessions/:id` | 球局詳情 |
| `POST /sessions/:id/join` | 報名。**會在網頁版後台「名單漏斗」建立一筆來源為「其他」的名單**，備註以「[App 報名]」開頭 |
| `POST /assistant` | AI 助理（與網頁版 AI 獲客相同的偏好抽取與推薦邏輯） |

這些端點是公開的（App 使用者不是後台管理員），已加入格式驗證與簡易頻率限制。

## 啟動

先啟動網頁版後端（在專案根目錄）：

```bash
npm install
npm run dev          # http://localhost:3000
```

再啟動 App：

```bash
cd mobile
npm install
cp .env.example .env # 視需要修改 EXPO_PUBLIC_API_URL
npx expo start
```

- **瀏覽器：** 按 `w`，用手機尺寸檢視最快。
- **實機（Expo Go）：** 掃描終端機的 QR Code。手機要和電腦在同一個網路，並把 `EXPO_PUBLIC_API_URL` 或 App 內「我的 → 伺服器連線」改成電腦的區網位址，例如 `http://192.168.1.20:3000`。
- **Android 模擬器：** 伺服器位址用 `http://10.0.2.2:3000`。
- **iOS 模擬器：** 用 `http://localhost:3000`。

## 與網頁版整合成同一個網址（驗證版）

在專案根目錄執行 `npm run build:app`，會把 App 的網頁版輸出到 `public/app`，之後網頁版的 `/app` 就是這個 App，並自動使用同一個網域的 API（不需要設定伺服器位址）。

- 本機：`npm run dev` 後開啟 http://localhost:3000/app
- Netlify：Pull Request 的部署預覽（deploy preview）會自動執行 `npm run build:preview`，所以預覽網址加上 `/app` 就能看到。正式站的建置不受影響。
- 若 App 打包失敗，只會略過 `/app`，網頁版仍會正常部署。

## 帳號與登入

App 需要先登入才能使用：Email 加密碼註冊或登入，登入後設定運動偏好。偏好會存在帳號上，換裝置登入會自動帶回；報名時會把帳號 Email 寫進後台名單備註。

- 這是球友專用的帳號，**不使用 Supabase Auth**。後台登入用的是 Supabase Auth，若把球友也放進去，球友就能登入後台，所以兩者刻意分開。
- API：`POST /api/mobile/v1/auth/register`、`/auth/login`、`GET`／`PUT /auth/me`（取得帳號與儲存偏好）、`/auth/credentials`（LINE 帳號補上 Email 登入）、`/auth/line/start`／`/auth/line/callback`／`/auth/line/exchange`（LINE 登入與綁定）。報名 `POST /sessions/:id/join` 需帶 `Authorization: Bearer <token>`。
- 密碼用 scrypt 雜湊；登入憑證是 HMAC 簽章的 token，30 天有效。登入與註冊有頻率限制。
- 本機開發不用設定任何東西，帳號存在 `.data/app-users.json`（已被 git 忽略）。
- 部署到 Netlify 等無伺服器環境需要三項設定：
  1. 在 Supabase 執行 `supabase/migrations/006_app_users.sql`（資料表沒有任何公開權限，只有伺服器能存取）。
  2. 環境變數 `SUPABASE_SERVICE_ROLE_KEY`（只放在伺服器端，不要加 `NEXT_PUBLIC_` 前綴）。
  3. 環境變數 `MOBILE_AUTH_SECRET`（16 字元以上的隨機字串，例如 `openssl rand -hex 32`）。未設定時正式環境的註冊與登入會回覆「帳號服務尚未設定完成」。

## LINE 登入

登入頁同時提供「使用 LINE 登入」和 Email 登入，兩種方式可以綁在同一個帳號：

- 用 LINE 登入會自動建立帳號（沒有 Email 與密碼）。之後在「我的 > 登入方式」可以補上 Email 與密碼。
- 用 Email 註冊的帳號，可以在「我的 > 登入方式」按「綁定 LINE」，之後兩種方式進到同一個帳號。
- **不會用 LINE 回傳的 Email 自動合併帳號。** 這個 App 目前不驗證 Email，如果自動合併，有人可以先用別人的 Email 註冊，等本人用 LINE 登入後仍握有密碼。要合併只能由已登入的本人主動綁定。
- 流程是 OAuth 2.0 / OpenID Connect：伺服器產生簽章的 state，LINE 回呼 `/api/mobile/v1/auth/line/callback`，伺服器用授權碼換 id_token 並驗證（含 nonce），再導回 App 並帶一張 2 分鐘有效的 ticket。ticket 要搭配 App 一開始產生、只存在該裝置的 verifier 才能換成登入 token，所以別人拿到你的回呼網址也無法登入。回呼網址是由伺服器固定組出來的，沒有開放轉址的風險。
- 網頁版會離開 App 到 LINE 再回到 `/app/auth-callback`；手機版用系統瀏覽器視窗（`expo-web-browser`），回到 `crewplay://auth-callback`。

## 後台人員用同一組帳號登入

CrewPlay 後台人員（在 Supabase Authentication > Users 建立的帳號）可以直接用網頁版的 Email 與密碼登入 App，不用另外註冊。

- 登入時先比對 App 自己的帳號；找不到或密碼不符時，才用同一組 Email 與密碼向 Supabase Auth 驗證。驗證用的是一個不存 session 的暫時連線，所以不會順便登入網頁版。
- 通過後會建立（或找到）一個連著該 Supabase 使用者的 App 帳號（`app_users.supabase_user_id`），「我的 > 登入方式」會顯示「後台帳號」。之後換密碼只要在網頁版改，App 立刻跟著用新密碼。
- **這是單向的：球友帳號不會進 Supabase，所以球友仍然進不了後台。**
- 如果有人先用同一個 Email 在 App 註冊（App 不驗證 Email），等後台人員第一次登入時，那個搶先註冊的帳號會被刪除並由後台帳號取代，原本發出的登入憑證也會失效，避免搶先註冊的人保有進入後台人員帳號的途徑。
- 後台帳號不能在 App 另外設定密碼，也可以綁定 LINE。
- 需要在 Supabase 執行 `supabase/migrations/008_app_users_staff.sql`。不需要新的環境變數，用的是網站原本的 `NEXT_PUBLIC_SUPABASE_URL` 與 `NEXT_PUBLIC_SUPABASE_ANON_KEY`。
- 本機沒有 Supabase 時，可以用 `STAFF_AUTH_MOCK_USERS="staff@crewplay.test:密碼"` 啟動 dev server 來模擬（只在非正式環境有效），`npm run mobile:smoke` 會跟著跑這組測試。

### 申請與設定

1. 到 [LINE Developers](https://developers.line.biz/console/) 建立 Provider，再建立 **LINE Login** 頻道（Channel type 選 LINE Login，App types 勾 Web app）。
2. 在頻道的 **LINE Login** 分頁，Callback URL 填 `https://你的網域/api/mobile/v1/auth/line/callback`。每個網域要各登錄一筆，所以 Netlify 的 deploy preview 網址也要另外加，或改用固定的正式網域測試。
3. 設定環境變數（Netlify 與本機 `.env.local` 都一樣）：
   - `LINE_LOGIN_CHANNEL_ID`：Basic settings 的 Channel ID
   - `LINE_LOGIN_CHANNEL_SECRET`：Basic settings 的 Channel secret（只放伺服器端）
   - `LINE_LOGIN_REDIRECT_BASE`：選填，固定網域（例如 `https://app.crewplay.tw`），省略時用請求的網域
4. 在 Supabase 執行 `supabase/migrations/007_app_users_line.sql`。
5. 頻道要切換成 **Published** 才能讓其他人登入；要取得使用者 Email 需另外向 LINE 申請權限，沒有也能登入（我們不依賴它）。

沒有設定頻道時：本機開發會自動使用**測試模式**，登入頁的按鈕會跳到一個模擬的 LINE 授權畫面，方便驗證整個流程；正式環境（`NODE_ENV=production`）沒有設定頻道時，按鈕會直接隱藏。

手機版 App 的回呼網址 scheme 是 `crewplay://`（`app.json` 的 `scheme`），在 Expo Go 裡無法使用，需要用 development build 或正式版測試。

## 驗證

```bash
# 後端 API（需先 npm run dev）
npm run mobile:smoke     # 在專案根目錄；會建立一筆測試名單

# App
cd mobile
npm run typecheck
npx expo export --platform web   # 確認可以打包
```

## 目前限制

- 球局為示範資料（`src/lib/ai-acquisition/mock-data.ts`），尚未接真實球局庫存；報名只會建立後台名單，不會扣名額。
- 帳號與偏好會同步到伺服器，但「我的球局」仍只存在手機本機，換裝置不會帶過去。目前沒有忘記密碼、Email 驗證與刪除帳號功能，也只支援 LINE 一種第三方登入。
- 不支援在 App 內取消報名，也沒有推播通知。
- 在 Netlify 這類無伺服器環境，後台名單需要設定 Supabase 才能保存。

## 上架前還需要

- 準備正式圖示與啟動畫面，確認 `app.json` 的 `tw.crewplay.app` 套件名稱。
- 用 EAS Build 建立 iOS 與 Android 版本（`npx eas-cli@latest build`），並填寫正式的 `EXPO_PUBLIC_API_URL`（需為 https）。
- 補上忘記密碼與 Email 驗證、真實球局資料與取消報名，再收緊公開端點的 CORS（環境變數 `MOBILE_CORS_ORIGIN`）。
