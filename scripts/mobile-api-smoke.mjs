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
