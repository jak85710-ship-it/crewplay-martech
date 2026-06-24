import { promises as fs } from "fs";
import path from "path";
import { MOCK_AAR_POSTS, MOCK_LEADS, MOCK_TAGS } from "@/lib/data/mock";
import type { AarPost, Lead, Tag } from "@/types/database";

export interface DemoPage {
  id: string;
  slug: string;
  display_name: string;
  type: "venue" | "host";
  sport: import("@/lib/demo/mock-data").DemoSport;
  created_at: string;
}

export interface Venue {
  id: string;
  name: string;
  sport: string;
  city: string;
  created_at: string;
}

export interface QrCode {
  id: string;
  venue_id: string;
  code: string;
  destination_type: "website" | "line";
  scan_count: number;
  created_at: string;
}

export interface QrScan {
  id: string;
  qr_code_id: string;
  scanned_at: string;
  user_agent: string | null;
}

interface LocalStore {
  leads: Lead[];
  tags: Tag[];
  lead_tags: { lead_id: string; tag_id: string }[];
  aar_posts: AarPost[];
  demo_pages: DemoPage[];
  venues: Venue[];
  qr_codes: QrCode[];
  qr_scans: QrScan[];
  settings?: {
    stale_thresholds?: Partial<
      import("@/lib/crm/stale-config").StaleThresholds
    >;
    weekly_report_push?: import("@/lib/reports/push-log").WeeklyReportPushLog;
  };
}

const STORE_PATH = path.join(process.cwd(), ".data", "store.json");

const DEFAULT_STORE: LocalStore = {
  leads: MOCK_LEADS.map(({ tags, ...lead }) => lead),
  tags: MOCK_TAGS,
  lead_tags: MOCK_LEADS.flatMap((lead) =>
    (lead.tags ?? []).map((tag) => ({ lead_id: lead.id, tag_id: tag.id }))
  ),
  aar_posts: MOCK_AAR_POSTS,
  demo_pages: [],
  venues: [
    {
      id: "venue-1",
      name: "A 羽球館",
      sport: "羽球",
      city: "台北市",
      created_at: new Date().toISOString(),
    },
    {
      id: "venue-2",
      name: "B 桌球館",
      sport: "桌球",
      city: "新北市",
      created_at: new Date().toISOString(),
    },
  ],
  qr_codes: [],
  qr_scans: [],
};

async function ensureStore(): Promise<LocalStore> {
  try {
    const raw = await fs.readFile(STORE_PATH, "utf-8");
    return JSON.parse(raw) as LocalStore;
  } catch {
    await fs.mkdir(path.dirname(STORE_PATH), { recursive: true });
    await fs.writeFile(STORE_PATH, JSON.stringify(DEFAULT_STORE, null, 2));
    return structuredClone(DEFAULT_STORE);
  }
}

async function saveStore(store: LocalStore): Promise<void> {
  await fs.mkdir(path.dirname(STORE_PATH), { recursive: true });
  await fs.writeFile(STORE_PATH, JSON.stringify(store, null, 2));
}

export function newId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
}

export async function readLocalStore(): Promise<LocalStore> {
  return ensureStore();
}

export async function writeLocalStore(store: LocalStore): Promise<void> {
  await saveStore(store);
}

export async function getLocalLeadsWithTags(): Promise<Lead[]> {
  const store = await readLocalStore();
  const tagMap = new Map(store.tags.map((t) => [t.id, t]));
  return store.leads.map((lead) => ({
    ...lead,
    tags: store.lead_tags
      .filter((lt) => lt.lead_id === lead.id)
      .map((lt) => tagMap.get(lt.tag_id))
      .filter(Boolean) as Tag[],
  }));
}

export type { LocalStore };
