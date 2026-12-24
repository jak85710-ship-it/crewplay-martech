const base = process.env.BASE_URL ?? "http://localhost:3000";
let failed = 0;
const check = (name, ok, extra) => {
  if (!ok) failed++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}`);
  if (!ok && extra) console.log(extra);
};
const req = async (path, init) => {
  const res = await fetch(`${base}/api/mobile/v1${path}`, init);
  return { status: res.status, headers: res.headers, data: res.status === 204 ? null : await res.json() };
};
const send = (method) => (path, body, token) =>
  req(path, {
    method,
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify(body),
  });
const post = send("POST");
const put = send("PUT");
const me = (token) => req("/auth/me", token ? { headers: { Authorization: `Bearer ${token}` } } : undefined);

const meta = await req("/meta");
check("meta：回傳選項與網頁版連結", meta.status === 200 && meta.data.sports.length === 4 && meta.data.webUrl && meta.headers.get("access-control-allow-origin"));

const preflight = await req("/sessions", { method: "OPTIONS" });
check("CORS 預檢回 204", preflight.status === 204);

const all = await req("/sessions");
check("sessions：列出全部球局", all.status === 200 && all.data.total >= 10);

const filtered = await req("/sessions?sport=羽球&city=新北市");
check("sessions：篩選運動與地區", filtered.data.sessions.every((s) => s.sport === "羽球" && s.city === "新北市") && filtered.data.total > 0);

const ranked = await req("/sessions?pSport=羽球&pCity=新北市&pDistrict=板橋&pLevel=intermediate&pDays=週三&pSlots=evening&pBudget=200");
check("sessions：依偏好排序，板橋週三晚上中階排第一", ranked.data.sessions[0].id === "s1" && ranked.data.sessions[0].match.score === 100);

const search = await req("/sessions?q=桌球館");
check("sessions：關鍵字搜尋", search.data.sessions.length >= 1 && search.data.sessions.every((s) => s.venue.includes("桌球")));

const detail = await req("/sessions/s1");
check("sessions/[id]：取得詳情", detail.status === 200 && detail.data.session.venue.includes("板橋"));
const missing = await req("/sessions/nope");
check("sessions/[id]：不存在回 404", missing.status === 404);

const email = `smoke-${Date.now()}@example.com`;
const password = "smoke-pass-123";

check("register：Email 格式錯誤回 400", (await post("/auth/register", { email: "nope", password, name: "A" })).status === 400);
check("register：密碼太短回 400", (await post("/auth/register", { email, password: "short", name: "A" })).status === 400);
const reg = await post("/auth/register", { email: email.toUpperCase(), password, name: "App 測試用戶" });
check("register：建立帳號並回傳 token", reg.status === 201 && reg.data.token && reg.data.account.email === email && !("passwordHash" in reg.data.account), JSON.stringify(reg.data));
check("register：重複 Email 回 409", (await post("/auth/register", { email, password, name: "B" })).status === 409);

check("login：密碼錯誤回 401", (await post("/auth/login", { email, password: "wrong-password" })).status === 401);
check("login：帳號不存在回 401", (await post("/auth/login", { email: "nobody@example.com", password })).status === 401);
const login = await post("/auth/login", { email, password });
check("login：成功回傳 token 與帳號", login.status === 200 && login.data.token && login.data.account.name === "App 測試用戶", JSON.stringify(login.data));
const token = login.data.token;

check("me：沒帶 token 回 401", (await me()).status === 401);
check("me：竄改 token 回 401", (await me(token.slice(0, -2) + "xx")).status === 401);
const who = await me(token);
check("me：回傳帳號且尚無偏好", who.status === 200 && who.data.account.email === email && who.data.profile === null, JSON.stringify(who.data));

check("profile：缺少暱稱回 400", (await put("/auth/me", { profile: { sport: "羽球" } }, token)).status === 400);
const saved = await put("/auth/me", { profile: { name: "測試", contact: "a@b.co", sport: "羽球", city: "新北市", level: "intermediate", days: ["週三"], slots: ["evening"], budgetMax: 200, evil: "x" } }, token);
check("profile：儲存偏好並濾掉未知欄位", saved.status === 200 && saved.data.profile.sport === "羽球" && !("evil" in saved.data.profile), JSON.stringify(saved.data));
const relogin = await post("/auth/login", { email, password });
check("login：重新登入取回偏好", relogin.data.profile?.city === "新北市", JSON.stringify(relogin.data));

// ── LINE 登入（沒有設定頻道時使用測試模式的 provider）──
check("meta：回報 LINE 登入可用", meta.data.lineLogin === "mock" || meta.data.lineLogin === "line", String(meta.data.lineLogin));
const verifier = "v".repeat(48);
const startLine = async (opts = {}) => {
  const res = await post("/auth/line/start", { verifier, target: "web", ...opts.body }, opts.token);
  if (res.status !== 200) return { res };
  const state = new URL(res.data.url).searchParams.get("state");
  return { res, state };
};
const lineCallback = async (state, code) => {
  const r = await fetch(`${base}/api/mobile/v1/auth/line/callback?code=${encodeURIComponent(code)}&state=${encodeURIComponent(state)}`, { redirect: "manual" });
  const loc = r.headers.get("location") ?? "";
  return { status: r.status, loc, params: new URLSearchParams(loc.split("#")[1] ?? "") };
};
const lineId = Math.random().toString(36).slice(2, 10);

check("line/start：缺少 verifier 回 400", (await post("/auth/line/start", {})).status === 400);
check("line/start：帶無效 token 回 401", (await post("/auth/line/start", { verifier }, "bad.token")).status === 401);
const bad = await fetch(`${base}/api/mobile/v1/auth/line/callback?code=x&state=forged`, { redirect: "manual" });
check("line/callback：偽造 state 回 400", bad.status === 400);

if (meta.data.lineLogin === "mock") {
  const s1 = await startLine();
  const page = await fetch(s1.res.data.url);
  const html = await page.text();
  check("line mock：授權頁列出測試帳號", page.status === 200 && html.includes("測試模式") && html.includes("code=mock."));

  const cb = await lineCallback(s1.state, `mock.${lineId}.${encodeURIComponent("阿豪")}`);
  check("line/callback：成功後導回 App 並帶 ticket", cb.status === 302 && cb.loc.includes("/app/auth-callback#") && cb.params.get("ticket"), cb.loc);
  check("line/exchange：錯誤 verifier 回 401", (await post("/auth/line/exchange", { ticket: cb.params.get("ticket"), verifier: "x".repeat(48) })).status === 401);
  const ex = await post("/auth/line/exchange", { ticket: cb.params.get("ticket"), verifier });
  check("line/exchange：換到 token，帳號為 LINE 專屬", ex.status === 200 && ex.data.token && ex.data.account.name === "阿豪" && ex.data.account.lineLinked === true && ex.data.account.email === null && ex.data.account.hasPassword === false, JSON.stringify(ex.data));

  const again = await lineCallback((await startLine()).state, `mock.${lineId}.${encodeURIComponent("阿豪")}`);
  const ex2 = await post("/auth/line/exchange", { ticket: again.params.get("ticket"), verifier });
  check("line：同一個 LINE 帳號再次登入是同一個帳號", ex2.data.account?.id === ex.data.account.id);

  const cancelled = await fetch(`${base}/api/mobile/v1/auth/line/callback?error=access_denied&state=${encodeURIComponent((await startLine()).state)}`, { redirect: "manual" });
  check("line/callback：使用者取消會帶錯誤導回", (cancelled.headers.get("location") ?? "").includes("#error="));

  const lineToken = ex.data.token;
  const lineJoin = await post("/sessions/s2/join", { contact: "LINE: line_user" }, lineToken);
  check("join：LINE 登入的帳號可以報名", lineJoin.status === 200, JSON.stringify(lineJoin.data));

  const lineEmail = `line-${Date.now()}@example.com`;
  check("credentials：未登入回 401", (await post("/auth/credentials", { email: lineEmail, password })).status === 401);
  check("credentials：密碼太短回 400", (await post("/auth/credentials", { email: lineEmail, password: "short" }, lineToken)).status === 400);
  check("credentials：Email 已被註冊回 409", (await post("/auth/credentials", { email, password }, lineToken)).status === 409);
  const added = await post("/auth/credentials", { email: lineEmail, password }, lineToken);
  check("credentials：LINE 帳號加上 Email 登入", added.status === 200 && added.data.account.hasPassword === true && added.data.account.email === lineEmail, JSON.stringify(added.data));
  const emailLogin = await post("/auth/login", { email: lineEmail, password });
  check("login：同一個帳號可用 Email 登入", emailLogin.status === 200 && emailLogin.data.account.id === ex.data.account.id);
  check("credentials：不能重複設定", (await post("/auth/credentials", { email: lineEmail, password }, lineToken)).status === 400);

  // Email 帳號綁定 LINE
  const linkId = Math.random().toString(36).slice(2, 10);
  const sl = await startLine({ token });
  const linked = await lineCallback(sl.state, `mock.${linkId}.${encodeURIComponent("綁定測試")}`);
  const lex = await post("/auth/line/exchange", { ticket: linked.params.get("ticket"), verifier });
  check("line 綁定：Email 帳號綁上 LINE 後帳號不變", lex.status === 200 && lex.data.account.email === email && lex.data.account.lineLinked === true, JSON.stringify(lex.data));
  const viaLine = await lineCallback((await startLine()).state, `mock.${linkId}.${encodeURIComponent("綁定測試")}`);
  const vex = await post("/auth/line/exchange", { ticket: viaLine.params.get("ticket"), verifier });
  check("line 綁定：之後用 LINE 登入進到同一個帳號", vex.data.account?.id === lex.data.account.id);
  const other = await lineCallback((await startLine({ token: lineToken })).state, `mock.${linkId}.${encodeURIComponent("綁定測試")}`);
  check("line 綁定：LINE 已綁在其他帳號時回報錯誤", other.params.get("error")?.includes("已經綁定"), other.loc);
}

// ── 後台人員用網頁版的 Email 與密碼登入 App（需以 STAFF_AUTH_MOCK_USERS="email:password" 啟動 dev server）──
const staffMock = (process.env.STAFF_AUTH_MOCK_USERS ?? "").split(",")[0].trim().split(":");
if (staffMock.length === 2 && staffMock[0]) {
  const [staffEmail, staffPassword] = staffMock;
  const pre = await post("/auth/register", { email: staffEmail, password: "attacker-pass-1", name: "搶先註冊" });
  const staffLogin1 = await post("/auth/login", { email: staffEmail, password: staffPassword });
  check("staff：網頁版密碼可登入 App，並標記為後台帳號", staffLogin1.status === 200 && staffLogin1.data.account.staff === true && staffLogin1.data.account.email === staffEmail && staffLogin1.data.account.hasPassword === false, JSON.stringify(staffLogin1.data));
  if (pre.status === 201) {
    check("staff：搶先用同 Email 註冊的帳號被取代，舊 token 失效", (await me(pre.data.token)).status === 401);
    check("staff：搶先註冊者的密碼不能再登入", (await post("/auth/login", { email: staffEmail, password: "attacker-pass-1" })).status === 401);
  } else {
    check("staff：Email 已屬於後台帳號時不能被球友註冊", pre.status === 409);
  }
  const staffLogin2 = await post("/auth/login", { email: staffEmail, password: staffPassword });
  check("staff：再次登入是同一個帳號", staffLogin2.data.account?.id === staffLogin1.data.account.id);
  check("staff：錯誤密碼回 401", (await post("/auth/login", { email: staffEmail, password: "wrong-password" })).status === 401);
  check("staff：後台帳號不能另設 App 密碼", (await post("/auth/credentials", { email: "x@example.com", password }, staffLogin1.data.token)).status === 400);
  const staffJoin = await post("/sessions/s3/join", { contact: "LINE: staff" }, staffLogin1.data.token);
  check("staff：後台帳號可以報名", staffJoin.status === 200, JSON.stringify(staffJoin.data));
} else {
  console.log("SKIP  staff 登入測試（未設定 STAFF_AUTH_MOCK_USERS）");
}

check("join：未登入回 401", (await post("/sessions/s1/join", { name: "X", contact: "LINE: x" })).status === 401);
const badJoin = await post("/sessions/s1/join", { name: "", contact: "" }, token);
check("join：缺少聯絡方式回 400", badJoin.status === 400);

const join = await post("/sessions/s1/join", { contact: "LINE: app_smoke", deviceId: "smoke-device", note: "自動化測試" }, token);
check("join：報名成功並建立 CRM 名單", join.status === 200 && join.data.registration.status === "confirmed" && join.data.registration.id, JSON.stringify(join.data));

const assistant = await post("/assistant", { text: "我住板橋，週三晚上想找中階羽球局，預算 200 元以內" });
check("assistant：回傳推薦球局", assistant.status === 200 && assistant.data.recommendations[0]?.id === "s1" && assistant.data.reply.length > 0, JSON.stringify(assistant.data).slice(0, 300));

const turn1 = await post("/assistant", { text: "想找桌球", defaults: { city: "台北市" } });
check("assistant：偏好不足時追問", turn1.status === 200 && turn1.data.recommendations.length > 0 && turn1.data.nextQuestion, JSON.stringify(turn1.data).slice(0, 300));

const b2b = await post("/assistant", { text: "我是羽球團主，常常缺人" });
check("assistant：團主導向網頁版", b2b.data.webUrl && b2b.data.recommendations[0]?.kind === "feature");

const noSport = await post("/assistant", { text: "想找人一起打球" });
check("assistant：未提運動時追問運動", noSport.data.quickReplies.includes("羽球"));

check("assistant：空白輸入回 400", (await post("/assistant", { text: " " })).status === 400);

process.exit(failed ? 1 : 0);
