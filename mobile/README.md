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
- 沒有帳號系統，使用者資料與「我的球局」存在手機本機（AsyncStorage）。換手機或清除資料會消失。
- 不支援在 App 內取消報名，也沒有推播通知。
- 在 Netlify 這類無伺服器環境，後台名單需要設定 Supabase 才能保存。

## 上架前還需要

- 準備正式圖示與啟動畫面，確認 `app.json` 的 `tw.crewplay.app` 套件名稱。
- 用 EAS Build 建立 iOS 與 Android 版本（`npx eas-cli@latest build`），並填寫正式的 `EXPO_PUBLIC_API_URL`（需為 https）。
- 補上帳號登入、真實球局資料與取消報名，再收緊公開端點的 CORS（環境變數 `MOBILE_CORS_ORIGIN`）。
