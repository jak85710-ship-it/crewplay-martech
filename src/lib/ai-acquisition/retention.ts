import { LEVEL_LABEL } from "./labels";
import { MOCK_MEMBERS, type MockMember } from "./mock-data";
import { recommendSessions } from "./recommend";

export type RetentionSegment = "active" | "at_risk" | "churn_risk";

export interface RetentionRow {
  member: MockMember;
  risk: number;
  segment: RetentionSegment;
  signals: string[];
  trigger: string;
  message: string;
}

function assess(member: MockMember): Pick<RetentionRow, "risk" | "signals"> {
  let risk = 0;
  const signals: string[] = [];

  if (member.lastActiveDays >= 30) {
    risk += 50;
    signals.push(`已 ${member.lastActiveDays} 天未活躍`);
  } else if (member.lastActiveDays >= 14) {
    risk += 30;
    signals.push(`已 ${member.lastActiveDays} 天未活躍`);
  } else if (member.lastActiveDays >= 7) {
    risk += 15;
    signals.push(`已 ${member.lastActiveDays} 天未活躍`);
  }

  if (member.sessions30d === 0) {
    risk += 25;
    signals.push("近 30 天沒有參加球局");
  } else if (member.sessions30d <= 1) {
    risk += 10;
    signals.push("近 30 天僅參加 1 場");
  }

  if (member.plan === "trial" && (member.trialDay ?? 0) >= 7 && member.sessions30d === 0) {
    risk += 25;
    signals.push(`試用第 ${member.trialDay} 天仍未啟用`);
  }

  if (!signals.length) signals.push("活躍度正常");
  return { risk: Math.min(100, risk), signals };
}

export function buildRetention(): RetentionRow[] {
  return MOCK_MEMBERS.map((member) => {
    const { risk, signals } = assess(member);
    const segment: RetentionSegment =
      risk >= 60 ? "churn_risk" : risk >= 30 ? "at_risk" : "active";

    const top = recommendSessions(
      {
        sport: member.sport,
        level: member.level,
        city: member.city,
        district: member.district,
        days: member.days,
        slots: member.slots,
        budgetMax: null,
      },
      1
    )[0];

    const suggestion = top
      ? `${top.title}（${top.subtitle.split(" · ").slice(0, 2).join(" ")}）`
      : `${member.district}的${member.sport}新球局`;

    let trigger: string;
    let message: string;
    if (segment === "active") {
      trigger = "里程碑／回饋觸發";
      message = `${member.name}，這個月你已經打了 ${member.sessions30d} 場${member.sport}，謝謝你的參與！下一場推薦：${suggestion}。`;
    } else if (member.plan === "trial") {
      trigger = "試用啟用提醒（D+7 未報名任何球局）";
      message = `${member.name}，你的試用已進行 ${member.trialDay} 天，還沒報名過球局。幫你挑了適合${LEVEL_LABEL[member.level]}的：${suggestion}，第一場可以先試打看看。`;
    } else {
      trigger = `喚醒觸發（${member.lastActiveDays} 天未活躍）`;
      message = `${member.name}，好久不見！你常打的${member.sport}在${member.district}有新球局：${suggestion}，想回來打球嗎？`;
    }

    return { member, risk, segment, signals, trigger, message };
  }).sort((a, b) => b.risk - a.risk);
}
