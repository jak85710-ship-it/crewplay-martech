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
const post = (path, body) =>
  req(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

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

const badJoin = await post("/sessions/s1/join", { name: "", contact: "" });
check("join：缺少欄位回 400", badJoin.status === 400);

const join = await post("/sessions/s1/join", { name: "App 測試用戶", contact: "LINE: app_smoke", deviceId: "smoke-device", note: "自動化測試" });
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
