# CrewPlay App 上架清單

App 本身已備好上架所需的設定（圖示、啟動畫面、版本號、EAS 設定、刪除帳號、隱私權政策與服務條款頁）。以下是你需要完成的帳號與設定。

## 1. 需要你準備的帳號

| 項目 | 費用 | 用途 |
| --- | --- | --- |
| Apple Developer Program | US$99 / 年 | 上架 App Store |
| Google Play Console | US$25 一次性 | 上架 Google Play |
| Expo 帳號（expo.dev） | 免費方案可用 | 雲端打包與送審（EAS） |

個人帳號與公司帳號的審核與顯示名稱不同。若要以公司名義上架，Apple 需要 D-U-N-S 編號，申請需要數天到數週。

## 2. 後台環境（正式站）

正式站需要有一個固定的 https 網址（下稱 `https://api.crewplay.tw`，請換成你的網域），並設定：

- `SUPABASE_SERVICE_ROLE_KEY`、`NEXT_PUBLIC_SUPABASE_URL`：並已執行 `supabase/migrations/006_app_users.sql`、`007_app_users_line.sql`、`008_app_users_apple.sql`、`009_app_users_apple_token.sql`。
- `MOBILE_AUTH_SECRET`：至少 32 字元的隨機字串（`openssl rand -base64 48`）。正式環境沒設定時，註冊與登入會回 503。
- `LINE_LOGIN_CHANNEL_ID`、`LINE_LOGIN_CHANNEL_SECRET`：若要開放 LINE 登入（設定步驟見 `README.md`）。
- `NEXT_PUBLIC_CREWPLAY_SUPPORT_EMAIL`：客服信箱，會顯示在隱私權政策、服務條款與刪除帳號頁。
- `NEXT_PUBLIC_LINE_OA_URL`：LINE 官方帳號連結（選填）。
- `ASSISTANT_LLM_API_KEY`：AI 助理使用 OpenAI 模型時才需要（選填）。沒有設定時使用規則版。

官網揪團資料不需要 migration、首次匯入或排程。**伺服器要先更新到讀取官網資料的版本，再發布這一版 App**，新版 App 用到舊伺服器沒有的欄位。部署後先確認 `https://<正式網域>/api/mobile/v1/sessions?limit=1` 的 `total` 接近官網的揪團數，且 `stale` 為 `false`。

## 3. 打包與送審

```bash
cd mobile
npm i -g eas-cli          # 或使用 npx eas-cli
eas login
eas init                  # 建立 EAS 專案並寫入 projectId
```

1. 把 `eas.json` 裡 `REPLACE-WITH-PRODUCTION-DOMAIN` 換成正式網址。正式版（`production`）若網址不是 https 或仍是佔位字，打包會直接失敗，避免上架一個連不到後台的 App。
2. 打包：

```bash
eas build --platform ios --profile production
eas build --platform android --profile production
```

3. 送審：

```bash
eas submit --platform ios --profile production
eas submit --platform android --profile production
```

首次打包時 EAS 會引導你建立憑證與簽章，Apple 需要登入你的 Apple Developer 帳號。Google Play 第一次需要在 Console 手動上傳第一個版本（之後才能用 `eas submit`）。

之後每次更新，`eas.json` 已設定 `autoIncrement`，版本號會自動遞增。

## 4. 審核前必須處理的事

- **Apple 4.8（登入服務）**：已加入 Sign in with Apple（iOS 登入頁最上方的黑色按鈕，Android 與網頁版不顯示）。送審前請到 Apple Developer 的 Identifiers 為 `tw.crewplay.app` 開啟 Sign in with Apple 能力；用 EAS 打包時會自動處理。正式站可用 `APPLE_BUNDLE_ID` 覆寫驗證的 bundle id（預設 `tw.crewplay.app`）。
- **Apple 帳號刪除與授權撤銷**：Apple 要求刪除使用 Sign in with Apple 的帳號時一併撤銷授權。程式已完成：登入時用授權碼換取 refresh token 並保存，刪除帳號時呼叫 `appleid.apple.com/auth/revoke`。要啟用，請在 Apple Developer 的 Keys 建立一把啟用 Sign in with Apple 的金鑰（下載一次性的 .p8），並在正式站設定 `APPLE_TEAM_ID`、`APPLE_KEY_ID`、`APPLE_PRIVATE_KEY`（.p8 的完整內容，換行可寫成 `\n`），同時執行 `009_app_users_apple_token.sql`。沒設定時登入與刪除仍可用，只是不撤銷。這段只用假的 Apple 回應與本機金鑰測過，沒有打過真正的 Apple。
- **Apple 登入尚未在實機測試**：伺服器端的簽章、發行者、audience、到期驗證已用本機產生的金鑰測過（`node --experimental-strip-types scripts/apple-token-test.mjs`），但需要 EAS 打出的 iOS 開發版或 TestFlight 版在實機走一次。
- **帳號刪除**：App 內已有「我的 → 刪除帳號」，網頁說明頁為 `/account-deletion`（Google Play 資料安全表單需要填這個網址）。
- **隱私權政策網址**：`https://<正式網域>/privacy`（兩家商店都要填）。
- **不強制登入（Apple 5.1.1(v)）**：看球局、詳情與 AI 助理都不需要登入，只有儲存偏好需要。
- **支援網址**：`https://<正式網域>/support`（App Store 必填）。
- **審核員測試帳號**：請先建立一組 Email 與密碼帳號，填在 App Store Connect 的「App 審核資訊」與 Play Console 的「App 存取權」。不要只給 LINE 登入。
- **隱私權政策與服務條款內容**是依目前的功能撰寫的草稿，上架前請讓熟悉台灣個資法的人看過，並確認客服信箱已設定。
- 目前 App 不處理付款，因此不需要 In-App Purchase。若日後加入線上付款，實體活動預約屬於實體服務，可以用外部金流，但仍需先確認審核規範。

## 5. 商店資料

### 基本

- App 名稱：CrewPlay
- Bundle ID / Package：`tw.crewplay.app`（若要改，請在第一次打包前改 `app.json`，上架後無法更改）
- 分類：運動（Sports）
- 年齡分級：4+ / 一般觀眾（無暴力、無使用者互相溝通內容）

### 副標題（App Store，30 字內）

找羽球、匹克球、排球、桌球揪團

### 簡短說明（Google Play，80 字內）

快速找到附近的羽球、匹克球、排球、桌球球局，並前往 CrewPlay 官網預約。

### 完整說明

CrewPlay 讓你用幾個簡單的偏好，找到適合你的運動球局。

- 選擇運動、地區、程度與方便的時段，馬上看到適合的球局
- 球局頁面清楚列出時間、場地、費用與團主的介紹
- 一鍵前往 CrewPlay 官網預約（需要官網的 LINE 或 Email 登入）
- AI 助理用對話幫你挑選球局，也能回答報名與取消的問題
- 不登入也能找球局；用 Apple、LINE 或 Email 登入後可以儲存偏好

目前以羽球最多，也有匹克球、排球、桌球等球局。

### Google Play 資料安全（依目前功能填寫）

| 資料類型 | 是否蒐集 | 用途 | 是否分享 |
| --- | --- | --- | --- |
| 姓名（暱稱） | 是 | 帳號管理、App 功能 | 否 |
| Email | 是 | 帳號管理 | 否 |
| 使用者 ID（Apple / LINE 識別碼） | 是 | 帳號管理 | 否 |
| 電話或其他聯絡方式 | 否（報名在官網進行） | | |
| 與 AI 助理的對話 | 是，不保存 | App 功能 | 只有設定 `ASSISTANT_LLM_API_KEY` 時會傳給 OpenAI 處理，送出前移除姓名與聯絡方式 |
| 精確或大概位置 | 否 | | |
| 付款資訊 | 否 | | |

- 資料傳輸是否加密：是（HTTPS）
- 使用者是否可要求刪除資料：是（App 內刪除帳號，網址 `/account-deletion`）
- 是否有廣告或第三方追蹤：否

### App Store 隱私權「營養標籤」

蒐集並與使用者連結：聯絡資訊（姓名、Email）、識別碼（使用者 ID），用途皆為 App 功能。不用於追蹤。若設定了 `ASSISTANT_LLM_API_KEY`，請再依 Apple 的說明確認 AI 助理的對話內容要如何申報。

## 6. 截圖需求

- iPhone：6.9 吋（1320×2868）至少 1 張、最多 10 張；建議 3 到 5 張。
- Android：手機截圖至少 2 張，另需 1024×500 的主視覺圖片與 512×512 圖示。
- 建議畫面：探索球局列表（含照片）、球局詳情、AI 助理、我的球局、個人偏好。

## 7. 圖示素材

目前的圖示、啟動畫面是用網站上的 CrewPlay 標誌放大產生，原始檔解析度偏低（約 200 像素寬），邊緣會稍微模糊。建議提供向量檔（SVG / AI）或 1024 像素以上的標誌，更新 `assets/icon.png`、`android-icon-foreground.png`、`android-icon-monochrome.png`、`splash-icon.png`。
