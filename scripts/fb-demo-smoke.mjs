const base = process.env.BASE_URL ?? "http://localhost:3000";

const post = async (path, body) => {
  const res = await fetch(`${base}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return { status: res.status, data: await res.json() };
};

let failed = 0;
const check = (name, ok, extra) => {
  if (!ok) failed++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}`);
  if (!ok && extra) console.log(extra);
};

async function playCommenter(campaign, post_, comment) {
  const context = {
    postId: post_.postId,
    persona: campaign.persona,
    sport: campaign.sport,
    city: campaign.city,
  };
  const messages = [];
  let last;
  for (const line of comment.script) {
    messages.push({ role: "lead", text: line });
    const { status, data } = await post("/api/fb-demo/messenger", {
      leadName: comment.authorName,
      senderId: comment.authorId,
      context,
      messages,
    });
    if (status !== 200) throw new Error(JSON.stringify(data));
    messages.push(data.reply);
    last = data;
  }
  return last;
}

const scenarios = [
  { persona: "player", expect: { 林小宇: "sales_ready", "Joyce Chen": "sales_ready", 陳大偉: "nurture", "Amy W.": "disqualified" } },
  { persona: "organizer", expect: { 阿凱團主: "sales_ready", "Eric 主揪": "sales_ready" } },
  { persona: "venue", expect: { 李館長: "sales_ready", 王老闆: "nurture" } },
];

for (const scenario of scenarios) {
  const campaign = { persona: scenario.persona, sport: "羽球", city: "新北市", dailyBudget: 500, durationDays: 7 };
  const copy = await post("/api/fb-demo/copy", campaign);
  check(`[${scenario.persona}] 產生貼文與廣告文案`, copy.status === 200 && copy.data.copy.postVariants.length === 2 && copy.data.copy.ad.objective === "MESSAGES");

  const published = await post("/api/fb-demo/publish", { ...campaign, message: copy.data.copy.postVariants[0].text });
  check(
    `[${scenario.persona}] 模擬發布並取得成效與留言`,
    published.status === 200 &&
      published.data.provider === "mock" &&
      published.data.insights.impressions === 500 * 7 * 28 &&
      published.data.comments.length >= 2 &&
      published.data.comments.every((c) => c.aiReply),
    JSON.stringify(published.data).slice(0, 400)
  );

  for (const comment of published.data.comments) {
    const result = await playCommenter(campaign, published.data.post, comment);
    const want = scenario.expect[comment.authorName];
    check(
      `[${scenario.persona}] ${comment.authorName} -> ${want}`,
      result.qualification.verdict === want,
      JSON.stringify(result.qualification, null, 2)
    );
    if (want === "sales_ready") {
      check(`[${scenario.persona}] ${comment.authorName} 收到追蹤連結`, Boolean(result.reply.cta?.url.includes("utm_source=facebook")));
    }
  }
}

const bad = await post("/api/fb-demo/messenger", { messages: [] });
check("messenger 格式錯誤回 400", bad.status === 400);
const badPublish = await post("/api/fb-demo/publish", { persona: "player", sport: "羽球", city: "新北市", dailyBudget: 1, durationDays: 7, message: "x" });
check("publish 預算過低回 400", badPublish.status === 400);

process.exit(failed ? 1 : 0);
