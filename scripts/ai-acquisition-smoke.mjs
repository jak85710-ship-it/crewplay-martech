const base = process.env.BASE_URL ?? "http://localhost:3000";

const cases = [
  {
    name: "球友：偏好完整",
    text: "我住板橋，這週三晚上想找中階羽球局，預算 200 元以內",
    contact: "LINE: demo",
    expect: (r) =>
      r.extraction.profile.persona === "player" &&
      r.extraction.profile.sport === "羽球" &&
      r.extraction.profile.district === "板橋" &&
      r.extraction.profile.budgetMax === 200 &&
      r.intent.label === "hot" &&
      r.recommendations[0]?.id === "s1" &&
      r.followUps.length === 4,
  },
  {
    name: "團主：痛點抽取",
    text: "我是羽球團主，每週臨時缺人又常有人放鴿子，收費對帳也很花時間，在台北",
    expect: (r) =>
      r.extraction.profile.persona === "organizer" &&
      r.extraction.profile.painPoints.length === 3 &&
      r.recommendations.every((rec) => rec.kind === "feature") &&
      r.followUps.every((m) => m.needsHumanReview),
  },
  {
    name: "場館：身分與功能推薦",
    text: "我經營新莊的桌球館，平日白天空檔很多，訂不滿，每個月對帳也很麻煩",
    expect: (r) =>
      r.extraction.profile.persona === "venue" &&
      r.recommendations[0]?.id === "f-billing" &&
      r.recommendations.length === 2,
  },
  {
    name: "資訊不足：低意圖並補問",
    text: "想找人一起打球",
    expect: (r) =>
      r.intent.label === "cold" && r.extraction.nextQuestion !== null,
  },
];

let failed = 0;
for (const c of cases) {
  const res = await fetch(`${base}/api/ai-acquisition/run`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text: c.text, contact: c.contact }),
  });
  const data = await res.json();
  const ok = res.ok && c.expect(data);
  if (!ok) failed++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${c.name}`);
  if (!ok) console.log(JSON.stringify(data, null, 2));
}

const bad = await fetch(`${base}/api/ai-acquisition/run`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ text: "   " }),
});
const badOk = bad.status === 400;
if (!badOk) failed++;
console.log(`${badOk ? "PASS" : "FAIL"}  空白輸入回傳 400`);

process.exit(failed ? 1 : 0);
