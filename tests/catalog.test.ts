import assert from "node:assert/strict";
import { test } from "node:test";
import { CatalogUnavailableError, createBookingLookup, createCatalog } from "../src/lib/crewplay/catalog";
import type { Snapshot, SnapshotStore } from "../src/lib/crewplay/snapshot-store";
import type { RawTeam, TeamSource } from "../src/lib/crewplay/types";
import { raw } from "./helpers";

const MIN = 60_000;
const many = (n: number): RawTeam[] =>
  Array.from({ length: n }, (_, i) => raw({ id: `00000000-0000-4000-8000-${String(i).padStart(12, "0")}`, sheet_row: i + 1, arena_name: `團${i}` }));

function setup(first: () => RawTeam[], stored: Snapshot | null = null) {
  const state = { answer: first, calls: 0, now: 1_000_000_000, stored, broken: false };
  const source: TeamSource = {
    listTeams: async () => {
      state.calls++;
      return state.answer();
    },
    bookingInfo: async () => ({ next: null, registered: 0, capacity: 10 }),
  };
  const store: SnapshotStore = {
    read: async () => {
      if (state.broken) throw new Error("store down");
      return state.stored;
    },
    write: async (s) => {
      if (state.broken) throw new Error("store down");
      state.stored = s;
    },
  };
  const make = () => createCatalog({ source, store, now: () => state.now });
  return { state, make, get: make() };
}
const down = () => {
  throw new Error("site down");
};

test("短時間內只抓一次，同時的請求共用一次抓取", async () => {
  const { state, get } = setup(() => many(100));
  await Promise.all([get(), get(), get()]);
  assert.equal(state.calls, 1);
  state.now += 5 * MIN;
  await get();
  assert.equal(state.calls, 1);
  state.now += 6 * MIN;
  await get();
  assert.equal(state.calls, 2);
});

test("官網掛掉時沿用上一份並標示 stale，恢復後更新", async () => {
  const { state, get } = setup(() => many(100));
  await get();
  state.now += 11 * MIN;
  state.answer = down;
  const kept = await get();
  assert.equal(kept.teams.length, 100);
  assert.equal(kept.stale, true);
  assert.equal(kept.updatedAt, new Date(1_000_000_000).toISOString());
  const calls = state.calls;
  await get();
  assert.equal(state.calls, calls, "一分鐘內不重複打官網");
  state.now += 2 * MIN;
  state.answer = () => many(101);
  const back = await get();
  assert.equal(back.teams.length, 101);
  assert.equal(back.stale, false);
});

test("新啟動的執行個體在官網掛掉時讀取保存的那一份", async () => {
  const { state, make } = setup(() => many(100));
  await make()();
  state.answer = down;
  state.now += 60 * MIN;
  const cold = await make()();
  assert.equal(cold.teams.length, 100);
  assert.equal(cold.stale, true);
});

test("新啟動的執行個體不重抓仍然新鮮的保存資料", async () => {
  const { state, make } = setup(() => many(100));
  await make()();
  state.now += 2 * MIN;
  await make()();
  assert.equal(state.calls, 1);
});

test("從來沒有資料又抓不到時回報無法使用，不拿示範資料頂替", async () => {
  const { state, get } = setup(down);
  await assert.rejects(get(), CatalogUnavailableError);
  assert.equal(state.calls, 2);
});

test("突然少很多團時先保留，持續一小時才接受", async () => {
  const { state, get, make } = setup(() => many(100));
  await get();
  state.answer = () => many(20);
  state.now += 11 * MIN;
  assert.equal((await get()).teams.length, 100);
  assert.equal((await make()()).teams.length, 100, "新的執行個體也不能接受");
  state.now += 30 * MIN;
  assert.equal((await get()).stale, true);
  state.now += 31 * MIN;
  const accepted = await get();
  assert.equal(accepted.teams.length, 20);
  assert.equal(accepted.stale, false);
});

test("短暫變少後恢復，計時重新開始", async () => {
  const { state, get } = setup(() => many(100));
  await get();
  state.answer = () => many(20);
  state.now += 11 * MIN;
  await get();
  state.answer = () => many(100);
  state.now += 2 * MIN;
  assert.equal((await get()).stale, false);
  assert.equal(state.stored?.shrunkSince, undefined);
});

test("保存的地方壞掉時仍能提供即時資料", async () => {
  const { state, get } = setup(() => many(100));
  state.broken = true;
  assert.equal((await get()).teams.length, 100);
});

test("團頁資料有快取，讀不到時回 null", async () => {
  let calls = 0;
  let now = 0;
  let fail = false;
  const lookup = createBookingLookup({
    now: () => now,
    source: {
      listTeams: async () => [],
      bookingInfo: async () => {
        calls++;
        if (fail) throw new Error("down");
        return { next: null, registered: 0, capacity: 10 };
      },
    },
  });
  await Promise.all([lookup("a"), lookup("a")]);
  await lookup("a");
  assert.equal(calls, 1);
  now += 11 * MIN;
  fail = true;
  assert.equal(await lookup("a"), null);
  await lookup("a");
  assert.equal(calls, 2);
});
