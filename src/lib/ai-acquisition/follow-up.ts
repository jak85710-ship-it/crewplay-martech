import { LEVEL_LABEL, PERSONA_LABEL, SLOT_LABEL } from "./labels";
import type {
  FollowUpMessage,
  IntentScore,
  Profile,
  Recommendation,
} from "./types";

const SITE_URL =
  process.env.NEXT_PUBLIC_CREWPLAY_SITE_URL ?? "https://www.crewplay.tw";

function describePrefs(profile: Profile): string {
  const place = profile.district ?? profile.city ?? "";
  const day = profile.days.join("、");
  const slot = profile.slots.map((s) => SLOT_LABEL[s]).join("、");
  const level = profile.level ? LEVEL_LABEL[profile.level] : "";
  return `${place}${day}${slot}的${level}${profile.sport ?? "運動"}`;
}

function playerMessages(
  profile: Profile,
  recs: Recommendation[]
): Omit<FollowUpMessage, "needsHumanReview">[] {
  const prefs = describePrefs(profile);
  const top = recs[0];

  if (!top) {
    return [
      {
        id: "p-d0",
        sendAtLabel: "立即",
        trigger: "事件：完成偏好填寫，但暫無符合球局",
        channel: "LINE（模擬）",
        body: `嗨，收到你想找「${prefs}」的需求了！目前還沒有完全符合的球局，我們會先幫你登記候補，一有新球局馬上通知你。也歡迎告訴我可以放寬的條件（地區、時段、程度）。`,
      },
    ];
  }

  const list = recs
    .map((r, i) => `${i + 1}. ${r.title}｜${r.subtitle.split(" · ").slice(0, 2).join(" ")}`)
    .join("\n");

  return [
    {
      id: "p-d0",
      sendAtLabel: "立即",
      trigger: "事件：完成偏好填寫",
      channel: "LINE（模擬）",
      body: `嗨，看到你想找「${prefs}」，幫你挑了 ${recs.length} 個適合的球局：\n${list}\n\n回覆數字就能幫你保留名額。`,
    },
    {
      id: "p-d1",
      sendAtLabel: "D+1 20:00",
      trigger: "規則：24 小時內未回覆",
      channel: "LINE（模擬）",
      body: `提醒一下，${top.title} 目前${top.spotsLeft ? `剩 ${top.spotsLeft} 個名額` : "名額有限"}。${top.reasons[0] ?? ""}，要不要先幫你保位？第一次參加可先試打看看。`,
    },
    {
      id: "p-d3",
      sendAtLabel: "D+3 12:00",
      trigger: "規則：72 小時內未回覆",
      channel: "LINE（模擬）",
      body: `想確認一下推薦的球局是否合適？如果時間或地點不方便，告訴我想調整的條件，我再幫你重新配對。`,
    },
    {
      id: "p-d7",
      sendAtLabel: "D+7 19:00",
      trigger: "規則：7 天未互動",
      channel: "LINE（模擬）",
      body: `這週在${profile.district ?? profile.city ?? "你附近"}又新增了${profile.sport ?? "運動"}球局，想看看嗎？不想再收到通知，回覆「停止」即可。`,
    },
  ];
}

function b2bMessages(
  profile: Profile,
  recs: Recommendation[]
): Omit<FollowUpMessage, "needsHumanReview">[] {
  const role = PERSONA_LABEL[profile.persona];
  const pains = profile.painPoints.length
    ? profile.painPoints.join("、")
    : "球局經營上的日常負擔";
  const features = recs.map((r) => r.title).join("、");

  return [
    {
      id: "b-d0",
      sendAtLabel: "立即",
      trigger: "事件：完成需求填寫",
      channel: "LINE（模擬）",
      body: `${role}您好，聽到您提到「${pains}」，CrewPlay 針對這類情境有：${features}。先回覆您目前每月大約辦幾場球局，我幫您抓一個適合的試用方式。`,
    },
    {
      id: "b-d2",
      sendAtLabel: "D+2 10:00",
      trigger: "規則：48 小時內未回覆",
      channel: "LINE（模擬）",
      body: `提供 15 分鐘線上 Demo，用${profile.sport ?? "您的運動類型"}的實際情境示範，並試算可節省的時間。Demo 與試算：${SITE_URL}/demo`,
    },
    {
      id: "b-d5",
      sendAtLabel: "D+5 14:00",
      trigger: "規則：看過 Demo 但未開通試用",
      channel: "LINE（模擬）",
      body: `如果 Demo 內容有符合需求，我們可以先幫您開通 14 天試用，不需綁定付款方式。需要我協助匯入現有球友名單嗎？`,
    },
  ];
}

export function generateFollowUps(
  profile: Profile,
  recs: Recommendation[],
  intent: IntentScore
): FollowUpMessage[] {
  const drafts =
    profile.persona === "player"
      ? playerMessages(profile, recs)
      : b2bMessages(profile, recs);

  return drafts.map((draft, index) => ({
    ...draft,
    needsHumanReview:
      profile.persona !== "player" || (intent.label === "hot" && index === 0),
  }));
}
