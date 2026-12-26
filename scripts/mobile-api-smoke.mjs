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
check("meta：回傳選項與網頁版連結", meta.status === 200 && meta.data.sports.length >= 8 && meta.data.cities.length >= 14 && meta.data.webUrl && meta.headers.get("access-control-allow-origin"));

const preflight = await req("/sessions", { method: "OPTIONS" });
check("CORS 預檢回 204", preflight.status === 204);

const all = await req("/sessions");
const list = all.data.sessions ?? [];
check("sessions：列出官網的真實揪團，不含示範資料", all.status === 200 && all.data.total >= 100 && all.data.total === list.length && all.data.sample === false && list.every((s) => /^[0-9a-f-]{36}$/.test(s.id)), JSON.stringify(all.data).slice(0, 300));
check("sessions：舊版 App 會直接顯示的欄位都有值", list.every((s) => [s.venue, s.host, s.sport, s.city, s.day, s.timeLabel, s.level, s.spotsLeft].every((v) => typeof v === "string" && v) && s.price != null));
check("sessions：篩選選項的數量加總等於全部", all.data.facets.sports.reduce((n, f) => n + f.count, 0) === all.data.total && all.data.facets.cities.reduce((n, f) => n + f.count, 0) === all.data.total);

const filtered = await req("/sessions?sport=羽球&city=新北市");
check("sessions：篩選運動與地區", filtered.data.sessions.every((s) => s.sport === "羽球" && s.city === "新北市") && filtered.data.total > 0);
check("sessions：官網的「臺」寫法也能篩選", (await req("/sessions?city=臺中市")).data.total === (await req("/sessions?city=台中市")).data.total);
check("sessions：篩選後的數量跟著其他條件變", filtered.data.facets.sports.find((f) => f.name === "羽球").count === filtered.data.total && filtered.data.facets.cities.find((f) => f.name === "新北市").count === filtered.data.total);
const byDay = await req("/sessions?day=週六&slot=evening");
check("sessions：星期與時段只回傳介紹有寫明的", byDay.data.sessions.every((s) => s.daysLabel) && typeof byDay.data.unknownDay === "number");

const ranked = await req("/sessions?pSport=羽球&pCity=高雄市&pLevel=intermediate&pDays=週三&pSlots=evening&pBudget=250");
const scores = ranked.data.sessions.map((s) => s.match.score);
check("sessions：依偏好排序", ranked.data.sessions[0].sport === "羽球" && ranked.data.sessions[0].city === "高雄市" && scores.every((n, i) => !i || scores[i - 1] >= n));

const paged = await req("/sessions?limit=20&offset=20");
check("sessions：分頁與完整清單的順序一致", paged.data.sessions.length === 20 && paged.data.total === all.data.total && paged.data.sessions[0].id === list[20].id);

const search = await req(`/sessions?q=${encodeURIComponent(list[0].venue)}`);
check("sessions：關鍵字搜尋", search.data.sessions.some((s) => s.id === list[0].id));
check("sessions：找不到時回空清單", (await req("/sessions?q=沒有這個場館")).data.total === 0);

const detail = await req(`/sessions/${list[0].id}`);
const team = detail.data.session;
check("sessions/[id]：詳情含原文、地圖與官網預約頁", detail.status === 200 && team.venue === list[0].venue && team.introduce && team.mapsUrl.startsWith("https://www.google.com/maps/") && team.bookingUrl.endsWith(`/book/${team.id}`), JSON.stringify(detail.data).slice(0, 400));
check("sessions/[id]：官網場次讀不到時不自行推算", team.booking.available ? team.booking.next === null || /^\d{4}-\d{2}-\d{2}$/.test(team.booking.next.date) : team.booking.next === null);
const missing = await req("/sessions/nope");
check("sessions/[id]：不存在回 404", missing.status === 404 && (await req("/sessions/s1")).status === 404);

const withPhoto = list.find((s) => s.photo);
const photo = await fetch(`${base}${withPhoto.photo}`, { redirect: "manual" });
check("photo：舊版 App 的照片路徑會轉到官網照片", photo.status === 302 && photo.headers.get("location") === withPhoto.photoUrl);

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

// ── LINE 原生 SDK 登入（測試模式用 mock token；LINE_STUB=1 時伺服器需載入 line-verify-stub.mjs）──
check("meta：只有真正的 LINE 頻道才回傳 lineChannelId", meta.data.lineLogin === "line" ? /^\d+$/.test(meta.data.lineChannelId) : meta.data.lineChannelId === null, String(meta.data.lineChannelId));
const nonce = `n${Date.now()}`;
const native = (body, token) => post("/auth/line/native", { nonce, ...body }, token);
check("line/native：缺少 idToken 回 400", (await native({})).status === 400);
check("line/native：缺少 nonce 回 400", (await post("/auth/line/native", { idToken: "aaa.bbb.ccc" })).status === 400);
const badNative = await native({ idToken: "aaa.bbb.ccc" });
check("line/native：無效的 idToken 回 400", badNative.status === 400 && badNative.data.error.includes("驗證失敗"), JSON.stringify(badNative.data));
check("line/native：帶無效的登入 token 回 401", (await native({ idToken: "aaa.bbb.ccc" }, "bad.token")).status === 401);

const stubbed = process.env.LINE_STUB === "1";
if (meta.data.lineLogin === "mock" || stubbed) {
  const idToken = (id, name) => `${stubbed ? `stub.${nonce}` : "mock"}.${id}.${encodeURIComponent(name)}`;
  const newId = () => Math.random().toString(36).slice(2, 10);

  const id1 = newId();
  const n1 = await native({ idToken: idToken(id1, "原生阿豪"), userId: "Uforged", displayName: "假名字" });
  check("line/native：首次登入建立帳號，忽略 App 自報的身分", n1.status === 200 && n1.data.token && n1.data.account.name === "原生阿豪" && n1.data.account.lineLinked === true && n1.data.account.hasPassword === false && n1.data.profile === null, JSON.stringify(n1.data));
  check("line/native：token 可用於 /auth/me", (await me(n1.data.token)).data.account?.id === n1.data.account.id);
  check("line/native：再次登入回到同一個帳號", (await native({ idToken: idToken(id1, "原生阿豪") })).data.account?.id === n1.data.account.id);

  const linkEmail = `native-${Date.now()}@example.com`;
  const owner = (await post("/auth/register", { email: linkEmail, password, name: "綁定者" })).data;
  const id2 = newId();
  const nl = await native({ idToken: idToken(id2, "LINE 名字") }, owner.token);
  check("line/native 綁定：帳號不變並綁上 LINE", nl.status === 200 && nl.data.account.id === owner.account.id && nl.data.account.email === linkEmail && nl.data.account.lineLinked === true, JSON.stringify(nl.data));
  check("line/native 綁定：重送同一個請求結果相同", (await native({ idToken: idToken(id2, "LINE 名字") }, owner.token)).data.account?.id === owner.account.id);
  check("line/native 綁定：之後用 LINE 登入進到同一個帳號", (await native({ idToken: idToken(id2, "LINE 名字") })).data.account?.id === owner.account.id);
  const taken = await native({ idToken: idToken(id1, "原生阿豪") }, owner.token);
  check("line/native 綁定：LINE 已綁在其他帳號回 409", taken.status === 409 && taken.data.error.includes("已經綁定"), JSON.stringify(taken.data));

  if (stubbed) {
    const wrongNonce = await post("/auth/line/native", { idToken: idToken(id1, "原生阿豪"), nonce: "other-nonce" });
    check("line/native：nonce 不符回 400", wrongNonce.status === 400, JSON.stringify(wrongNonce.data));
    check("line/native：LINE 無回應時回 503，不是 4xx", (await native({ idToken: "stub-down" })).status === 503);
  } else {
    const { state } = await startLine();
    const viaWeb = await lineCallback(state, idToken(id1, "原生阿豪"));
    const wex = await post("/auth/line/exchange", { ticket: viaWeb.params.get("ticket"), verifier });
    check("line/native：與瀏覽器流程進到同一個帳號", wex.data.account?.id === n1.data.account.id);
  }
}

// 報名在官網進行：舊版 App 的表單必須得到「尚未送出」，不能顯示成功
const join = await post(`/sessions/${list[0].id}/join`, { contact: "LINE: app_smoke" }, token);
check("join：不建立假的報名，回 409 並指向官網", join.status === 409 && !join.data.registration && join.data.error.includes("尚未送出") && join.data.bookingUrl.endsWith(`/book/${list[0].id}`), JSON.stringify(join.data));
check("join：不存在的揪團回 404", (await post("/sessions/s1/join", {}, token)).status === 404);

// ── 刪除帳號與公開的法律頁面 ──
const del = (token, body) =>
  req("/auth/me", { method: "DELETE", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify(body ?? {}) });
const delEmail = `delete-${Date.now()}@example.com`;
const delReg = await post("/auth/register", { email: delEmail, password, name: "待刪除" });
check("delete：未登入回 401", (await req("/auth/me", { method: "DELETE" })).status === 401);
check("delete：沒帶密碼回 403，帳號還在", (await del(delReg.data.token)).status === 403 && (await me(delReg.data.token)).status === 200);
check("delete：密碼錯誤回 403", (await del(delReg.data.token, { password: "wrong-password" })).status === 403);
check("delete：密碼正確刪除帳號", (await del(delReg.data.token, { password })).status === 200);
check("delete：刪除後舊 token 與密碼都不能用", (await me(delReg.data.token)).status === 401 && (await post("/auth/login", { email: delEmail, password })).status === 401);
if (meta.data.lineLogin === "mock") {
  const lineDelId = Math.random().toString(36).slice(2, 10);
  const lt = (await post("/auth/line/exchange", { ticket: (await lineCallback((await startLine()).state, `mock.${lineDelId}.x`)).params.get("ticket"), verifier })).data.token;
  check("delete：LINE 專屬帳號不需密碼即可刪除", (await del(lt)).status === 200 && (await me(lt)).status === 401);
}
// ── Sign in with Apple（開發模式用 mock token）──
const appleId = Math.random().toString(36).slice(2, 10);
const apple1 = await post("/auth/apple", { identityToken: `mock-apple.${appleId}`, fullName: "蘋果球友" });
check("apple：首次登入建立帳號", apple1.status === 200 && apple1.data.account.appleLinked === true && apple1.data.account.email === null);
const apple2 = await post("/auth/apple", { identityToken: `mock-apple.${appleId}` });
check("apple：同一個 Apple 帳號登入回到同一個帳號", apple2.status === 200 && apple2.data.account.id === apple1.data.account.id);
const apple3 = await post("/auth/apple", { identityToken: `mock-apple.${appleId}x` });
check("apple：不同 Apple 帳號是不同使用者", apple3.status === 200 && apple3.data.account.id !== apple1.data.account.id);
check("apple：token 可用於 /auth/me", (await me(apple1.data.token)).status === 200);
check("apple：偽造 token 回 401", (await post("/auth/apple", { identityToken: "aaa.bbb.ccc" })).status === 401);
check("apple：缺少 token 回 400", (await post("/auth/apple", {})).status === 400);
check("apple：帳號可刪除且不需密碼", (await del(apple1.data.token)).status === 200 && (await me(apple1.data.token)).status === 401);
await del(apple3.data.token);

for (const path of ["/privacy", "/terms", "/account-deletion", "/support"]) {
  const page = await fetch(`${base}${path}`, { redirect: "manual" });
  check(`法律頁面可公開讀取：${path}`, page.status === 200 && (await page.text()).includes("CrewPlay"));
}

const known = new Map(list.map((s) => [s.id, s.venue]));
const real = (r) => r.data.recommendations.every((x) => known.get(x.id) === x.title);
const assistant = await post("/assistant", { text: "高雄週三晚上想找中階羽球，預算 250 元以內" });
check("assistant：推薦的都是真實揪團", assistant.status === 200 && assistant.data.recommendations.length > 0 && real(assistant), JSON.stringify(assistant.data).slice(0, 300));
const followUp = await post("/assistant", { text: "第一個多少錢？", history: ["高雄週三晚上想找中階羽球，預算 250 元以內"] });
check("assistant：只帶歷史訊息也能回答第一個", followUp.data.recommendations[0]?.id === assistant.data.recommendations[0].id, JSON.stringify(followUp.data).slice(0, 300));
const none = await post("/assistant", { text: "台東羽球" });
check("assistant：沒有符合時說明並列出最接近的真實揪團", none.data.reply.includes("沒有符合") && none.data.recommendations.length > 0 && real(none));
const cancel = await post("/assistant", { text: "怎麼取消報名" });
check("assistant：取消規則", cancel.data.reply.includes("20 分") && cancel.data.link.url.endsWith("/my/bookings"));
check("assistant：沒有設定金鑰時使用規則版", assistant.data.engine === "rules" || Boolean(process.env.ASSISTANT_LLM_API_KEY));

const turn1 = await post("/assistant", { text: "想找桌球", defaults: { city: "台北市" } });
check("assistant：偏好的縣市沒有時照實說明", turn1.status === 200 && turn1.data.recommendations.length > 0 && real(turn1), JSON.stringify(turn1.data).slice(0, 300));

const b2b = await post("/assistant", { text: "我是羽球團主，常常缺人" });
check("assistant：非球友的問題不導向後台，改回到找揪團", !b2b.data.webUrl && b2b.data.recommendations.length === 0 && b2b.data.quickReplies.includes("羽球"), JSON.stringify(b2b.data));

const noSport = await post("/assistant", { text: "想找人一起打球" });
check("assistant：未提運動時追問運動", noSport.data.quickReplies.includes("羽球"));

check("assistant：空白輸入回 400", (await post("/assistant", { text: " " })).status === 400);

process.exit(failed ? 1 : 0);
