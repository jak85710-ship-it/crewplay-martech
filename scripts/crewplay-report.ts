/**
 * Reads the live public list the way the app's server does and compares it with the site's own numbers.
 *   npm run crewplay:report            counts and entries worth checking with their organisers
 *   npm run crewplay:report -- --pages also opens every team page (slowly) to compare the site's next slot with the text
 */
import { bookingWarnings, buildTeams } from "../src/lib/crewplay/parse";
import { crewplaySite, readTeamList, SITE_ORIGIN } from "../src/lib/crewplay/source";
import type { BookingInfo, RawTeam, Team } from "../src/lib/crewplay/types";

const tally = (values: string[]) => {
  const m = new Map<string, number>();
  values.forEach((v) => m.set(v, (m.get(v) ?? 0) + 1));
  return [...m].sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join("、");
};

async function main() {
  const body = (await (await fetch(`${SITE_ORIGIN}/api/teams`, { headers: { "User-Agent": "CrewPlayApp-report/1.0" } })).json()) as { total: number; teams: RawTeam[] };
  const rows = readTeamList(body);
  const teams = buildTeams(rows, SITE_ORIGIN);
  const label = (t: Team) => `${t.order} ${t.name}`;
  const print = (title: string, list: string[]) => console.log(`\n${title}（${list.length}）\n${list.map((l) => `- ${l}`).join("\n")}`);

  console.log(`官網回報 ${body.total} 團，讀入 ${rows.length} 團，合併完全重複後 ${teams.length} 團`);
  console.log(`運動（合併前）：${tally(rows.map((r) => r.sport))}`);
  console.log(`運動（合併後）：${tally(teams.map((t) => t.sport))}`);
  console.log(`縣市（合併前）：${tally(rows.map((r) => r.region))}`);
  console.log(`縣市（合併後）：${tally(teams.map((t) => t.city))}`);
  const has = (f: (t: Team) => unknown) => teams.filter(f).length;
  console.log(`讀得出：星期 ${has((t) => t.schedule.days.length)}、時間 ${has((t) => t.schedule.blocks.length)}、程度 ${has((t) => t.level.text)}、金額 ${has((t) => t.fee.min !== null)}、自己的照片 ${has((t) => t.photo)}`);

  print("完全重複，已合併顯示", teams.filter((t) => t.duplicateIds.length).map((t) => `${label(t)}（另有 ${t.duplicateIds.map((id) => rows.find((r) => r.id === id)?.sheet_row).join("、")}）`));
  print("文字寫的是單次日期或較早的活動", teams.filter((t) => t.schedule.datedText).map((t) => `${label(t)}：${t.schedule.datedText}`));
  print("地點互相矛盾", teams.filter((t) => t.placeConflict || t.addressCity).map((t) => `${label(t)}：官網分在 ${t.city}，地址「${t.address}」，介紹寫「${t.place ?? "同地址"}」`));
  print("官網金額和費用文字對不上", teams.filter((t) => t.fee.min === null && rows.find((r) => r.id === t.id)?.fee_amount != null).map((t) => `${label(t)}：fee_amount ${rows.find((r) => r.id === t.id)?.fee_amount}，文字「${t.fee.label}」`));

  if (process.argv.includes("--pages")) {
    const wrong: string[] = [];
    let failed = 0;
    let read = 0;
    for (const team of teams) {
      const info: BookingInfo | null = await crewplaySite.bookingInfo(team.id, AbortSignal.timeout(10_000)).catch(() => null);
      if (info) read++;
      else failed++;
      const conflicts = bookingWarnings(team, info).filter((w) => w.startsWith("官網"));
      if (conflicts.length) wrong.push(`${label(team)}：${conflicts.join(" ")}`);
      await new Promise((resolve) => setTimeout(resolve, 400));
    }
    console.log(`\n團頁讀取 ${read} 成功、${failed} 失敗`);
    print("官網下一場次和介紹文字不一致", wrong);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
