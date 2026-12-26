# Netlify 部署步驟（CrewPlay MarTech Ops）

專案已包含 `netlify.toml` 與 `@netlify/plugin-nextjs`，照以下步驟完成上線。

## 1. 登入 Netlify CLI（只需一次）

在 PowerShell 執行：

```powershell
cd C:\Users\USER\crewplay-martech
npx netlify-cli login
```

瀏覽器會開啟授權頁，完成後回到終端機。

## 2. 建立站點並部署

```powershell
npx netlify-cli init
```

依提示選擇：

- **Create & configure a new project**
- Team：選你的 Netlify 帳號
- Site name：例如 `crewplay-martech`（會變成 `https://crewplay-martech.netlify.app`）
- Build command：直接 Enter（使用 `netlify.toml` 的 `npm run build`）
- Publish directory：直接 Enter（由 Next.js plugin 處理）

初始化完成後部署：

```powershell
npm run deploy:netlify
```

成功後終端機會顯示 **Website URL**。

## 3. 設定環境變數（必做）

Netlify 後台 → 你的站點 → **Site configuration** → **Environment variables**：

| 變數 | 說明 |
|------|------|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase 專案 URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon key |
| `NEXT_PUBLIC_CREWPLAY_SITE_URL` | `https://www.crewplay.tw` |
| `NEXT_PUBLIC_LINE_OA_URL` | LINE OA 連結 |
| `LINE_NOTIFY_TOKEN` | 選填，週報 LINE 推送 |
| `ASSISTANT_LLM_API_KEY` | 選填，AI 助理改用模型潤飾回答（OpenAI），沒有設定時用規則版 |

設定後：**Deploys** → **Trigger deploy** → **Deploy site** 重新部署。

## 4. Supabase 設定

1. 執行 `supabase/migrations/` 001 → 004
2. Authentication → Users 建立管理員
3. Authentication → URL Configuration → Site URL 改為你的 Netlify 網域

## 5. 驗收

- `https://你的站名.netlify.app/login` 可登入
- `/crm`、`/aar`、`/demo`、`/qr` 正常
- `/api/mobile/v1/sessions` 的 `total` 接近官網的揪團數，且 `stale` 為 `false`（揪團資料自動保存在 Netlify Blobs，不需設定）
- `/demo/[slug]`、`/api/qr/[code]` 公開可存取

## 替代：Git 連動（免 CLI）

1. 將 repo push 到 GitHub
2. [app.netlify.com](https://app.netlify.com) → **Add new site** → **Import an existing project**
3. 選 repo，Netlify 會自動讀取 `netlify.toml`
4. 設定環境變數後 Deploy

---

**注意：** Netlify 上必須使用 Supabase，本地 `.data/store.json` 不會保留。
