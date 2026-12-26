import assert from "node:assert/strict";
import { test } from "node:test";
import { bookingWarnings, buildTeams, parseBookingPage, parseFee, parseLevel, parseSchedule } from "../src/lib/crewplay/parse";
import { readTeamList } from "../src/lib/crewplay/source";
import { raw, row, teams } from "./helpers";

const schedule = (time: string, name = "測試") => {
  const s = parseSchedule(name, `地點：某館\n時間：${time}\n程度：不限`);
  return [s.daysLabel, s.timeLabel];
};

test("時間：各種寫法", () => {
  assert.deepEqual(schedule("每週一、 三、五、六14：00-16：00"), ["週一、三、五、六", "14:00–16:00"]);
  assert.deepEqual(schedule("(每日除週四)10:00-21:00時"), ["週一、二、三、五、六、日", "10:00–21:00"]);
  assert.deepEqual(schedule("晚上8點半到10點"), [null, "20:30–22:00"]);
  assert.deepEqual(schedule("19~21點"), [null, "19:00–21:00"]);
  assert.deepEqual(schedule("固定週二晚上20:30 - 22:30(打滿 2 小時)時"), ["週二", "20:30–22:30"]);
  assert.deepEqual(schedule("週三晚上20-22"), ["週三", "20:00–22:00"]);
});

test("時間：沒寫就是未標示，分不出早晚就照實說", () => {
  assert.deepEqual(schedule("團主另行通知"), [null, null]);
  assert.deepEqual(schedule("7:30-10:00時"), [null, "07:30–10:00（未註明上午或下午）"]);
  assert.deepEqual(parseSchedule("測試", "時間：7:30-10:00").slots, []);
});

test("時間：有日期且沒寫每週的視為單次或較早的活動", () => {
  assert.equal(row(196).schedule.datedText, "6/20");
  assert.equal(row(267).schedule.datedText, "2026/1/3");
  assert.equal(row(244).schedule.datedText, "06/76");
  assert.equal(row(12).schedule.datedText, null);
});

test("程度：不把男女不拘或拒收新手讀成歡迎新手", () => {
  const level = (text: string, name = "測試", sport = "羽球") => parseLevel(sport, name, `程度：${text}`);
  assert.deepEqual(level("不限男女 中階以上").buckets, ["intermediate", "advanced"]);
  assert.equal(level("5-6 級 (謝絕新手)").beginnerFriendly, false);
  assert.equal(level("5-6 級 (謝絕新手)").noBeginners, true);
  assert.equal(level("新手友善").beginnerFriendly, true);
  assert.deepEqual(level("7級以下(需懂規則)").buckets, ["beginner", "intermediate"]);
  assert.equal(parseLevel("羽球", "測試", "時間：週一").text, null);
  assert.equal(row(12).level.noBeginners || !row(12).level.beginnerFriendly, true);
});

test("費用：官網金額抓錯時不顯示金額，只留原文", () => {
  assert.deepEqual(parseFee("臨打一律1503小時 提供球/人", 1503), { label: "臨打一律1503小時 提供球/人", min: null, max: null });
  assert.deepEqual(parseFee("平分均攤", null), { label: "平分均攤", min: null, max: null });
  assert.deepEqual(parseFee("男：270 女生：250/人", 270), { label: "男：270 女生：250/人", min: 250, max: 270 });
  assert.deepEqual(parseFee("免費", 0), { label: "免費", min: 0, max: 0 });
  assert.deepEqual(parseFee("", null), { label: null, min: null, max: null });
  for (const n of [81, 84, 87, 198, 203]) assert.equal(row(n).fee.min, null, String(n));
});

test("重複：完全相同才合併，時段不同要保留", () => {
  assert.equal(row(81).id, row(83).id);
  assert.equal(row(81).duplicateIds.length, 1);
  const twice = buildTeams([raw({ introduce: "時間：週一 18:00-20:00" }), raw({ id: "00000000-0000-4000-8000-000000000002", introduce: "時間：週二 18:00-20:00" })], "https://crewplay.tw");
  assert.equal(twice.length, 2);
});

test("地點：矛盾的要標出來，地址以桃園開頭不算矛盾", () => {
  assert.equal(row(49).placeConflict, true);
  assert.equal(row(282).placeConflict, false);
  assert.equal(row(134).addressCity, "高雄市");
});

test("照片：相對路徑補上網址，官網共用圖不當成照片", () => {
  const list = Array.from({ length: 11 }, (_, i) => raw({ id: `00000000-0000-4000-8000-0000000000${10 + i}`, arena_name: `團${i}`, photo: i ? "/images/a1.jpg" : "/images/own.jpg" }));
  const built = buildTeams(list, "https://crewplay.tw");
  assert.equal(built[0].photo, "https://crewplay.tw/images/own.jpg");
  assert.equal(built[1].photo, null);
});

test("清單：空的、不完整或欄位壞掉的回應都不採用", () => {
  assert.throws(() => readTeamList({ total: 0, teams: [] }));
  assert.throws(() => readTeamList({ total: 279, teams: [raw({})] }));
  assert.throws(() => readTeamList("<html>"));
  assert.throws(() => readTeamList({ total: 2, teams: [raw({}), raw({ id: "bad" })] }));
  const mixed = [...Array.from({ length: 20 }, () => raw({})), raw({ arena_name: "" })];
  assert.equal(readTeamList({ total: 21, teams: mixed }).length, 20);
  assert.equal(readTeamList({ total: 2, teams: [raw({}), { ...raw({}), status: "draft" }] }).length, 1);
  assert.equal(readTeamList({ total: 1, teams: [raw({ photo: "javascript:alert(1)" })] })[0].photo, "");
});

const page = (slot: string, count = "") =>
  `<div><p>最近可約場次</p><p class="x">${slot}</p><p>預約場次為 7 天後的下一個固定時段。</p></div>${count}<script>最近可約場次 2030/01/01（二）</script>`;

test("團頁：讀出官網場次與人數，版面改變時丟出錯誤", () => {
  assert.deepEqual(parseBookingPage(page("2027/01/02（六）14:00–16:00", "<p>目前報名 0 / 10 人</p>")), {
    next: { date: "2027-01-02", weekday: "週六", start: "14:00", end: "16:00", label: "2027/01/02（六）14:00–16:00" }, registered: 0, capacity: 10,
  });
  assert.equal(parseBookingPage(page("2027/01/03（日）")).next?.start, null);
  assert.throws(() => parseBookingPage("<html>維護中</html>"));
});

test("提醒：官網場次和介紹不一致時要說", () => {
  const info = parseBookingPage(page("2027/01/02（六）20:00–22:00"));
  assert.match(bookingWarnings(row(6), info).join(), /官網場次是週六，但介紹文字寫週二、四/);
  assert.match(bookingWarnings(row(109), parseBookingPage(page("2027/01/02（六）02:00–05:00"))).join(), /官網時段是 02:00–05:00/);
  assert.match(bookingWarnings(row(196), info).join(), /6\/20/);
});

test("每一團都有名稱、縣市與運動，且不出現 NaN 或 undefined", () => {
  for (const t of teams) {
    assert.ok(t.name && t.city && t.sport);
    assert.doesNotMatch(JSON.stringify(t), /NaN|undefined/);
  }
});
