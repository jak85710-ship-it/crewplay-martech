# CrewPlay 手機 App

給球友使用的 CrewPlay App（Expo／React Native，iOS、Android、Web 共用同一份程式碼），後端直接使用上層資料夾的網頁版（Next.js）。

## 功能

| 畫面 | 說明 |
|---|---|
| 首次設定 | 暱稱、運動、地區、程度、方便的日子與時段、預算。之後可在「我的」重新編輯。 |
| 探索球局 | CrewPlay 官網所有公開的揪團。依偏好排序，可依運動、地區、星期、時段與文字篩選，捲到底自動載入更多，下拉重新整理。 |
| 球局詳情 | 時間、程度、費用、地址（可開 Google 地圖）、官網的下一場次、需要留意的矛盾與團主原文。「前往官網預約」會在 App 內的瀏覽器開啟官網。 |
| AI 助理 | 用一句話找球局、逐句修改條件、詢問某一團的細節，或問怎麼報名與取消。推薦卡片會開啟球局詳情。 |
| 我的球局 | 開啟官網的「我的預約」。舊版 App 留在手機裡的紀錄仍可查看，會標示為舊紀錄。 |
| 我的 | 未登入時顯示登入按鈕與客服；登入後有偏好、登入方式（Email、LINE）、LINE 客服連結、登出。開發版另外有伺服器連線測試。 |

## 與網頁版的串接

App 只呼叫網頁版的 `/api/mobile/v1/*`（程式在上層的 `src/app/api/mobile/` 與 `src/lib/mobile/`）：

| 端點 | 用途 |
|---|---|
| `GET /meta` | 網頁版與 LINE 連結、選項、版本資訊 |
| `GET /sessions` | 球局列表，支援 `sport`、`city`、`day`、`slot`、`q`、`limit`、`offset`，以及 `pSport`、`pCity`、`pLevel`、`pDays`、`pSlots`、`pBudget` 偏好排序 |
| `GET /sessions/:id` | 球局詳情，含官網的下一場次與預約網址 |
| `POST /sessions/:id/join` | 只為舊版 App 保留。不會建立報名，固定回 409 並附上官網預約網址 |
| `POST /assistant` | AI 助理，只會推薦官網現有的揪團。選填的模型設定見上層 `README.md` |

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
- **實機（Expo Go）：** 掃描終端機的 QR Code。手機要和電腦在同一個網路，並把 `EXPO_PUBLIC_API_URL` 或（僅開發版才有的）App 內「我的 → 伺服器連線」改成電腦的區網位址，例如 `http://192.168.1.20:3000`。
- **Android 模擬器：** 伺服器位址用 `http://10.0.2.2:3000`。
- **iOS 模擬器：** 用 `http://localhost:3000`。

## 與網頁版整合成同一個網址（驗證版）

在專案根目錄執行 `npm run build:app`，會把 App 的網頁版輸出到 `public/app`，之後網頁版的 `/app` 就是這個 App，並自動使用同一個網域的 API（不需要設定伺服器位址）。

- 本機：`npm run dev` 後開啟 http://localhost:3000/app
- Netlify：Pull Request 的部署預覽（deploy preview）會自動執行 `npm run build:preview`，所以預覽網址加上 `/app` 就能看到。正式站的建置不受影響。
- 若 App 打包失敗，只會略過 `/app`，網頁版仍會正常部署。

## 帳號與登入

不登入也能找球局、看詳情和使用 AI 助理；登入後可以設定運動偏好，列表會依偏好排序。可以用 Email 加密碼、LINE 或 Apple 登入。偏好會存在帳號上，換裝置登入會自動帶回。App 帳號和官網帳號是分開的，預約時要在官網另外登入。

- 這是球友專用的帳號，**不使用 Supabase Auth**。後台登入用的是 Supabase Auth，若把球友也放進去，球友就能登入後台，所以兩者刻意分開。
- API：`POST /api/mobile/v1/auth/register`、`/auth/login`、`GET`／`PUT /auth/me`（取得帳號與儲存偏好）、`/auth/credentials`（LINE 帳號補上 Email 登入）、`/auth/line/start`／`/auth/line/callback`／`/auth/line/exchange`（瀏覽器流程的 LINE 登入與綁定）、`/auth/line/native`（LINE 原生 SDK 的登入與綁定）。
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
- 網頁版會離開 App 到 LINE 再回到 `/app/auth-callback`；手機版用系統瀏覽器視窗（`expo-web-browser`），回到 `crewplay://auth-callback`。手機有裝 LINE 時，LINE App 可能會接手授權，再經由預設瀏覽器（例如 Chrome）以 `crewplay://auth-callback` 開回 App，這時由 `auth-callback` 畫面完成登入。

### 原生 SDK 登入（`POST /auth/line/native`）

給使用 LINE 原生 SDK 的 App 版本，LINE App 會直接開回 CrewPlay，不經過瀏覽器：

- App 送出 SDK 給的 `{ idToken, nonce }`。伺服器用自己的 Channel ID 與 nonce 向 LINE 的 verify 端點驗證，只採用 LINE 回覆的身分，不採用 App 自報的使用者 ID 或名稱。
- 沒帶 `Authorization` 是登入（第一次會建立帳號），帶了就是把 LINE 綁定到該帳號。成功時回傳格式與 `/auth/line/exchange` 相同。
- 錯誤：缺欄位或 LINE 不接受這個 token 回 400、登入憑證失效回 401、LINE 已綁在其他帳號回 409、連不到 LINE 回 503。
- `/meta` 的 `lineChannelId` 是 Channel ID（不是機密），只有設定了真正的頻道才有值，否則為 `null`，App 就改用瀏覽器流程。舊版 App 不讀這個欄位，不受影響。

### 申請與設定

1. 到 [LINE Developers](https://developers.line.biz/console/) 建立 Provider，再建立 **LINE Login** 頻道（Channel type 選 LINE Login，App types 勾 Web app）。
2. 在頻道的 **LINE Login** 分頁，Callback URL 填 `https://你的網域/api/mobile/v1/auth/line/callback`。每個網域要各登錄一筆，所以 Netlify 的 deploy preview 網址也要另外加，或改用固定的正式網域測試。
   - 要讓 iOS App 使用原生 SDK：App types 加勾 **Mobile app**，並把 iOS bundle ID 設為 `tw.crewplay.app`（iOS URL scheme 若有欄位，填 `line3rdp.tw.crewplay.app`）。原本的 Callback URL 要保留，瀏覽器流程仍會用到。
3. 設定環境變數（Netlify 與本機 `.env.local` 都一樣）：
   - `LINE_LOGIN_CHANNEL_ID`：Basic settings 的 Channel ID
   - `LINE_LOGIN_CHANNEL_SECRET`：Basic settings 的 Channel secret（只放伺服器端）
   - `LINE_LOGIN_REDIRECT_BASE`：選填，固定網域（例如 `https://app.crewplay.tw`），省略時用請求的網域
4. 在 Supabase 執行 `supabase/migrations/007_app_users_line.sql`。
5. 頻道要切換成 **Published** 才能讓其他人登入；要取得使用者 Email 需另外向 LINE 申請權限，沒有也能登入（我們不依賴它）。

沒有設定頻道時：本機開發會自動使用**測試模式**，登入頁的按鈕會跳到一個模擬的 LINE 授權畫面，方便驗證整個流程；正式環境（`NODE_ENV=production`）沒有設定頻道時，按鈕會直接隱藏。

手機版 App 的回呼網址 scheme 是 `crewplay://`（`app.json` 的 `scheme`），在 Expo Go 裡無法使用，需要用 development build 或正式版測試。

### iOS App 的原生 LINE 登入

iOS 版用 LINE 官方 SDK（`modules/line-login`，包裝 LineSDKSwift 的小型 Expo 模組），LINE App 授權後直接開回 CrewPlay，不經過瀏覽器：

- 只有 `/meta` 回傳 `lineChannelId` 時才使用。伺服器沒有回傳、Android、網頁版與 Expo Go 都改用上面的瀏覽器流程。
- 手機沒有安裝 LINE 時，SDK 會在 App 內開啟 LINE 的登入網頁。
- LINE 透過 `line3rdp.tw.crewplay.app://` 回到 App。這個 scheme 設在 `app.json` 的 `ios.scheme`，bundle ID 改變時要一起改。不要改寫在 `infoPlist` 的 `CFBundleURLTypes`，那會讓 `crewplay://` 失效。
- 沒有使用 `@xmartlabs/react-native-line`：6.0.1 的 config plugin 會修改 `AppDelegate` 的 `openURL`，而 SDK 58 改用 `SceneDelegate`，prebuild 會直接失敗。
- 登入失敗時，訊息括號內是 LINE SDK 的錯誤碼，例如 `LINE 2001/-1005`（後半是 iOS 的網路錯誤碼）。

### 網路錯誤

App 剛回到前景時 iOS 可能會中斷連線，所以送出請求前會先等 App 回到前景。GET、`/auth/line/exchange` 與 `/auth/line/native` 遇到網路錯誤會自動重試最多兩次；註冊、報名等其他請求不會重試。錯誤訊息括號內是原因代碼（`connection-lost`、`timeout`、`offline`、`dns`、`unreachable`、`tls`、`network`）。

## 驗證

```bash
# 後端 API（需先 npm run dev）
npm run mobile:smoke     # 在專案根目錄；會讀取官網的公開資料

# 選用：以假的 LINE 驗證回應測試「已設定頻道」的原生登入（Channel ID 與 secret 用假值即可）
LINE_LOGIN_CHANNEL_ID=1234567890 LINE_LOGIN_CHANNEL_SECRET=dummy NODE_OPTIONS="--import $PWD/scripts/line-verify-stub.mjs" npm run dev
LINE_STUB=1 npm run mobile:smoke

# App
cd mobile
npm run typecheck
npx expo export --platform web   # 確認可以打包
```

**正式版不會顯示「伺服器連線」**，也不會使用本機存下的自訂位址，一律用打包時的 `EXPO_PUBLIC_API_URL`（網頁版為同網域）。

## 球局資料與照片

球局來自 CrewPlay 官網的公開資料，由伺服器讀取與快取，做法見上層 `README.md` 的「官網揪團資料」。

- 官網沒寫的星期、時間、程度或費用會顯示「未標示」，不會推測。
- 下一場次與報名人數只顯示官網團頁上的內容。讀不到時會直接說明。
- 照片直接從官網載入。沒有自己的照片，或照片載入失敗時，顯示運動名稱的底圖。

## 目前限制

- App 看不到使用者在官網的報名，所以不會顯示「已報名」。
- 帳號與偏好會同步到伺服器。目前沒有忘記密碼與 Email 驗證功能。
- 取消報名要到官網操作，App 也沒有推播通知。

## 上架前還需要

- 準備正式圖示與啟動畫面，確認 `app.json` 的 `tw.crewplay.app` 套件名稱。
- 用 EAS Build 建立 iOS 與 Android 版本（`npx eas-cli@latest build`），並填寫正式的 `EXPO_PUBLIC_API_URL`（需為 https）。
- 補上忘記密碼與 Email 驗證，再收緊公開端點的 CORS（環境變數 `MOBILE_CORS_ORIGIN`）。
