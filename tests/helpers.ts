import { readFileSync } from "node:fs";
import { buildTeams } from "../src/lib/crewplay/parse";
import { readTeamList } from "../src/lib/crewplay/source";
import type { RawTeam, Team } from "../src/lib/crewplay/types";

/** Real public entries, chosen for how awkward they are to read. */
export const fixture = JSON.parse(readFileSync(new URL("./fixtures/teams.json", import.meta.url), "utf-8")) as { teams: RawTeam[] };
export const rows = readTeamList(fixture);
export const teams = buildTeams(rows, "https://crewplay.tw");

export function row(sheetRow: number): Team {
  const raw = rows.find((r) => r.sheet_row === sheetRow)!;
  return teams.find((t) => t.id === raw.id || t.duplicateIds.includes(raw.id))!;
}

export const raw = (over: Partial<RawTeam>): RawTeam & { status: string } => ({
  id: "00000000-0000-4000-8000-000000000001", sheet_row: 1, sport: "羽球", arena_name: "測試羽球團", introduce: "", photo: "", region: "高雄市",
  location: "高雄市左營區測試路1號", fee_amount: 200, fee_label: "200/人", is_featured: false, status: "published", ...over,
});
