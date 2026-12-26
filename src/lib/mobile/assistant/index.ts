import type { Level, Profile } from "@/lib/ai-acquisition/types";
import { getBookingInfo, type Catalog } from "@/lib/crewplay/catalog";
import { toTai } from "@/lib/crewplay/districts";
import { bookingWarnings } from "@/lib/crewplay/parse";
import type { BookingInfo } from "@/lib/crewplay/types";
import { clip } from "@/lib/mobile/sessions";
import { answerTeam, NEW_MEMORY, step, type Memory } from "./engine";
import { askModel } from "./llm";
import { placeText, whenText, type Hit, type Preferences } from "./search";

export interface AssistantDefaults {
  sport?: string | null;
  city?: string | null;
  district?: string | null;
  level?: Level | null;
  budgetMax?: number | null;
}

export interface AssistantInput {
  history: string[];
  text: string;
  defaults?: AssistantDefaults;
  /** Card ids the app last displayed, in order. Older builds do not send this and get the same cards by replay. */
  shown?: string[];
  /** The team last talked about. */
  focusId?: string | null;
}

export interface TeamCard {
  kind: "session";
  id: string;
  title: string;
  subtitle: string;
  score: number;
  reasons: string[];
  /** Only the reasons where the team is not what was asked for, or does not say. */
  differs: string[];
  sport: string;
  photoUrl: string | null;
  when: string;
  place: string;
  feeLabel: string | null;
  /** The next slot shown on the official site, or null when it could not be read. */
  nextDate: string | null;
  /** The site's next slot is on another day or time than the team's own text. */
  nextConflict: boolean;
  datedText: string | null;
}

export interface AssistantReply {
  reply: string;
  profile: Profile;
  recommendations: TeamCard[];
  nextQuestion: string | null;
  quickReplies: string[];
  intentScore: number;
  /** For build 1.0.0, which shows a 「前往網頁版」 button. */
  webUrl: string | null;
  link: { label: string; url: string } | null;
  focusId: string | null;
  engine: "rules" | "model";
}

export interface AssistantOptions {
  now?: number;
  bookingInfo?: (id: string, timeoutMs?: number) => Promise<BookingInfo | null>;
  /** Set only for signed-in users within their limit. */
  model?: { privateTerms: string[] } | null;
}

const LEVELS = ["beginner", "intermediate", "advanced"];

function preferences(d: AssistantDefaults = {}): Preferences {
  const text = (v: unknown) => (typeof v === "string" && v.trim() ? toTai(v.trim().slice(0, 10)) : null);
  return {
    sport: text(d.sport),
    city: text(d.city),
    level: LEVELS.includes(d.level as string) ? d.level : null,
    budgetMax: typeof d.budgetMax === "number" && d.budgetMax > 0 ? d.budgetMax : null,
  };
}

function toCard({ team, score, reasons, differs }: Hit, info: BookingInfo | null | undefined): TeamCard {
  const when = whenText(team);
  const place = placeText(team);
  return {
    kind: "session",
    id: team.id,
    title: team.name,
    subtitle: [clip(when, 40), place, team.fee.label ? clip(team.fee.label, 20) : "費用未標示"].join(" · "),
    score,
    reasons,
    differs,
    sport: team.sport,
    photoUrl: team.photo,
    when: clip(when, 60),
    place,
    feeLabel: team.fee.label ? clip(team.fee.label, 30) : null,
    nextDate: info?.next?.label ?? null,
    nextConflict: bookingWarnings(team, info ?? null).some((w) => w.startsWith("官網")),
    datedText: team.schedule.datedText,
  };
}

export async function runAssistant(catalog: Catalog, input: AssistantInput, options: AssistantOptions = {}): Promise<AssistantReply> {
  const { teams, byId } = catalog;
  const now = options.now ?? Date.now();
  const prefs = preferences(input.defaults);
  const lookup = options.bookingInfo ?? getBookingInfo;

  // Nothing is stored on the server: the conversation is rebuilt from the messages the app sends back.
  let memory: Memory = NEW_MEMORY;
  for (const earlier of input.history) memory = step(teams, memory, earlier, prefs, now).memory;
  const shown = input.shown?.filter((id) => byId.has(id)).slice(0, 5);
  if (shown?.length) memory = { ...memory, shown };
  if (input.focusId !== undefined && memory.searched) {
    memory = { ...memory, focus: input.focusId && byId.has(input.focusId) ? input.focusId : null };
  }

  const { memory: after, turn } = step(teams, memory, input.text, prefs, now);
  let cards = turn.cards;
  const infos = new Map(await Promise.all(cards.slice(0, 3).map(async (h) => [h.team.id, await lookup(h.team.id, 2_000)] as const)));

  let reply = turn.question
    ? turn.question.teams.map((t) => answerTeam(t, turn.question!.asks, turn.question!.topic, infos.get(t.id))).join("\n\n")
    : turn.reply;
  let engine: AssistantReply["engine"] = "rules";

  // Rules of the site (cancelling, payment) and requests to pick a sport have one right wording, so they skip the model.
  if (options.model && turn.pool.length && (turn.kind === "search" || turn.kind === "team")) {
    const answer = await askModel(
      { messages: [...input.history, input.text], candidates: turn.pool.map((h) => h.team), draft: reply, privateTerms: options.model.privateTerms },
      teams.map((t) => t.name)
    );
    if (answer) {
      engine = "model";
      reply = answer.reply;
      const picked = answer.pick.map((id) => turn.pool.find((h) => h.team.id === id)!);
      if (turn.kind === "search" && picked.length) cards = picked;
    }
  }

  const c = after.conditions;
  return {
    reply,
    profile: {
      persona: "player",
      sport: (c.sports[0] ?? prefs.sport ?? null) as Profile["sport"],
      level: c.level ?? prefs.level ?? null,
      city: c.cities[0] ?? prefs.city ?? null,
      district: c.district,
      days: c.days,
      slots: c.slots,
      budgetMax: c.budgetMax ?? prefs.budgetMax ?? null,
      urgent: false,
      painPoints: [],
    },
    recommendations: cards.map((h) => toCard(h, infos.get(h.team.id))),
    nextQuestion: turn.nextQuestion,
    quickReplies: turn.quickReplies,
    intentScore: Math.min(100, [c.sports.length, c.cities.length, c.days.length, c.slots.length || c.startFrom, c.level, c.budgetMax].filter(Boolean).length * 16),
    webUrl: turn.link?.url ?? null,
    link: turn.link,
    focusId: after.focus,
    engine,
  };
}
