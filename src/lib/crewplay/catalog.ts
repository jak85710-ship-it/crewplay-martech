import { buildTeams } from "./parse";
import { defaultSnapshotStore, type Snapshot, type SnapshotStore } from "./snapshot-store";
import { crewplaySite, SITE_ORIGIN } from "./source";
import type { BookingInfo, RawTeam, Team, TeamSource } from "./types";

const FRESH_MS = 10 * 60_000;
/** After a failed fetch, serve the last good list this long before asking the site again. */
const RETRY_MS = 60_000;
const TIMEOUT_MS = 4_000;
/** A list below this share of the last good one is held back until it has lasted SHRINK_CONFIRM_MS. */
const SHRINK_RATIO = 0.6;
const SHRINK_CONFIRM_MS = 60 * 60_000;

export class CatalogUnavailableError extends Error {}

export interface Catalog {
  teams: Team[];
  /** Resolves duplicate ids to the entry that is shown. */
  byId: Map<string, Team>;
  /** Published entries on the site, before exact duplicates are merged. */
  sourceTotal: number;
  updatedAt: string;
  /** The site could not be reached (or looked wrong) at the last check, so this is the last good list. */
  stale: boolean;
}

interface Options {
  source?: TeamSource;
  store?: SnapshotStore;
  now?: () => number;
}

export function createCatalog({ source = crewplaySite, store = defaultSnapshotStore(), now = Date.now }: Options = {}) {
  let snapshot: Snapshot | null = null;
  let catalog: Catalog | null = null;
  let checkedAt = 0;
  let lastCheckFailed = false;
  let inflight: Promise<Catalog> | null = null;

  const publish = (next: Snapshot, stale: boolean): Catalog => {
    if (catalog && snapshot?.rows === next.rows) {
      catalog = { ...catalog, stale, updatedAt: new Date(next.fetchedAt).toISOString() };
    } else {
      const teams = buildTeams(next.rows, SITE_ORIGIN);
      const byId = new Map(teams.flatMap((t) => [t.id, ...t.duplicateIds].map((id) => [id, t] as const)));
      catalog = { teams, byId, sourceTotal: next.rows.length, stale, updatedAt: new Date(next.fetchedAt).toISOString() };
    }
    snapshot = next;
    return catalog;
  };

  const save = (next: Snapshot) => store.write(next).catch((err) => console.error("team snapshot write failed", err));

  async function fetchRows(attempts: number): Promise<RawTeam[]> {
    for (let attempt = 1; ; attempt++) {
      try {
        return await source.listTeams(AbortSignal.timeout(TIMEOUT_MS));
      } catch (err) {
        if (attempt >= attempts) throw err;
        await new Promise((resolve) => setTimeout(resolve, 300 * attempt));
      }
    }
  }

  async function refresh(): Promise<Catalog> {
    const stored = await store.read().catch((err) => {
      console.error("team snapshot read failed", err);
      return null;
    });
    const usable = stored && Array.isArray(stored.rows) && stored.rows.length > 0 && Number.isFinite(stored.fetchedAt) ? stored : null;
    const known = usable && (!snapshot || usable.fetchedAt > snapshot.fetchedAt) ? usable : snapshot;
    if (known && !known.shrunkSince && now() - known.fetchedAt < FRESH_MS) {
      checkedAt = known.fetchedAt;
      lastCheckFailed = false;
      return publish(known, false);
    }

    checkedAt = now();
    try {
      const rows = await fetchRows(known ? 1 : 2);
      if (known && rows.length < known.rows.length * SHRINK_RATIO) {
        const since = known.shrunkSince ?? now();
        if (now() - since < SHRINK_CONFIRM_MS) {
          console.warn(`team list shrank from ${known.rows.length} to ${rows.length}; keeping the last good list for now`);
          const held = { ...known, shrunkSince: since };
          await save(held);
          lastCheckFailed = true;
          return publish(held, true);
        }
      }
      const next = { fetchedAt: now(), rows };
      await save(next);
      lastCheckFailed = false;
      return publish(next, false);
    } catch (err) {
      console.error("team list fetch failed", err);
      lastCheckFailed = true;
      if (known) return publish(known, true);
      throw new CatalogUnavailableError("no team list available");
    }
  }

  return async function getCatalog(): Promise<Catalog> {
    if (catalog && now() - checkedAt < (lastCheckFailed ? RETRY_MS : FRESH_MS)) return catalog;
    inflight ??= refresh().finally(() => {
      inflight = null;
    });
    return inflight;
  };
}

/** Per-team booking details, read from the team's page only when someone opens it. */
export function createBookingLookup({ source = crewplaySite, now = Date.now }: Pick<Options, "source" | "now"> = {}) {
  const cache = new Map<string, { at: number; info: BookingInfo | null; pending?: Promise<BookingInfo | null> }>();

  return async function getBookingInfo(id: string, timeoutMs = 3_500): Promise<BookingInfo | null> {
    const hit = cache.get(id);
    if (hit?.pending) return hit.pending;
    if (hit && now() - hit.at < (hit.info ? FRESH_MS : RETRY_MS)) return hit.info;
    if (cache.size > 500) cache.clear();
    const pending = source
      .bookingInfo(id, AbortSignal.timeout(timeoutMs))
      .catch((err) => {
        console.error("team page fetch failed", id, err instanceof Error ? err.message : err);
        return null;
      })
      .then((info) => {
        cache.set(id, { at: now(), info });
        return info;
      });
    cache.set(id, { at: now(), info: null, pending });
    return pending;
  };
}

export const getCatalog = createCatalog();
export const getBookingInfo = createBookingLookup();
