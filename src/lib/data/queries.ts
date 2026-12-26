import { isSupabaseConfigured } from "@/lib/supabase/client";
import { checkSupabaseHealth } from "@/lib/supabase/health";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";
import {
  getLocalLeadsWithTags,
  readLocalStore,
} from "@/lib/data/local-store";
import { getTotalScansInPeriod } from "@/lib/qr/scan-stats";
import { MOCK_AAR_POSTS, MOCK_LEADS, MOCK_TAGS } from "@/lib/data/mock";
import type { AarPost, Lead, LeadStage, Tag } from "@/types/database";
import type { DemoPage, QrCode, Venue } from "@/lib/data/local-store";

async function fetchLeadsWithTags(): Promise<Lead[]> {
  const supabase = await createClient();
  if (!supabase) return getLocalLeadsWithTags();

  const { data: leads, error: leadsError } = await supabase
    .from("leads")
    .select("*")
    .order("updated_at", { ascending: false });

  if (leadsError || !leads) return getLocalLeadsWithTags();

  const { data: leadTags } = await supabase.from("lead_tags").select("*");
  const { data: tags } = await supabase.from("tags").select("*");

  const tagMap = new Map((tags ?? []).map((t) => [t.id, t as Tag]));

  return leads.map((lead) => ({
    ...(lead as Lead),
    tags: (leadTags ?? [])
      .filter((lt) => lt.lead_id === lead.id)
      .map((lt) => tagMap.get(lt.tag_id))
      .filter(Boolean) as Tag[],
  }));
}

export async function getLeads(): Promise<Lead[]> {
  if (!isSupabaseConfigured()) return getLocalLeadsWithTags();
  return fetchLeadsWithTags();
}

export async function getLeadsByStage(stage: LeadStage): Promise<Lead[]> {
  const leads = await getLeads();
  return leads.filter((l) => l.stage === stage);
}

export async function getTags(): Promise<Tag[]> {
  if (!isSupabaseConfigured()) {
    const store = await readLocalStore();
    return store.tags;
  }

  const supabase = await createClient();
  if (!supabase) {
    const store = await readLocalStore();
    return store.tags;
  }

  const { data, error } = await supabase
    .from("tags")
    .select("*")
    .order("name");

  if (error || !data) {
    const store = await readLocalStore();
    return store.tags;
  }
  return data as Tag[];
}

export async function getAarPosts(): Promise<AarPost[]> {
  if (!isSupabaseConfigured()) {
    const store = await readLocalStore();
    return store.aar_posts;
  }

  const supabase = await createClient();
  if (!supabase) {
    const store = await readLocalStore();
    return store.aar_posts;
  }

  const { data, error } = await supabase
    .from("aar_posts")
    .select("*")
    .order("published_at", { ascending: false });

  if (error || !data) {
    const store = await readLocalStore();
    return store.aar_posts;
  }
  return data as AarPost[];
}

export async function getDemoPages(): Promise<DemoPage[]> {
  const normalize = (pages: DemoPage[]) =>
    pages.map((p) => ({ ...p, sport: p.sport ?? "badminton" }));

  if (!isSupabaseConfigured()) {
    const store = await readLocalStore();
    return normalize(store.demo_pages);
  }

  const supabase = await createClient();
  if (!supabase) {
    const store = await readLocalStore();
    return normalize(store.demo_pages);
  }

  const { data, error } = await supabase
    .from("demo_pages")
    .select("*")
    .order("created_at", { ascending: false });

  if (error || !data) {
    const store = await readLocalStore();
    return normalize(store.demo_pages);
  }
  return normalize(data as DemoPage[]);
}

export async function getDemoPageBySlug(
  slug: string
): Promise<DemoPage | null> {
  if (!isSupabaseConfigured()) {
    const pages = await getDemoPages();
    return pages.find((p) => p.slug === slug) ?? null;
  }

  const { data, error } =
    (await createServiceClient()?.from("demo_pages").select("*").eq("slug", slug).maybeSingle()) ?? {};
  if (error) throw new Error(error.message);
  return data ? { ...(data as DemoPage), sport: data.sport ?? "badminton" } : null;
}

export async function getVenues(): Promise<Venue[]> {
  if (!isSupabaseConfigured()) {
    const store = await readLocalStore();
    return store.venues;
  }

  const supabase = await createClient();
  if (!supabase) {
    const store = await readLocalStore();
    return store.venues;
  }

  const { data, error } = await supabase
    .from("venues")
    .select("*")
    .order("name");

  if (error || !data) {
    const store = await readLocalStore();
    return store.venues;
  }
  return data as Venue[];
}

export async function getQrCodes(): Promise<
  (QrCode & { venue?: Venue })[]
> {
  const venues = await getVenues();
  const venueMap = new Map(venues.map((v) => [v.id, v]));

  if (!isSupabaseConfigured()) {
    const store = await readLocalStore();
    return store.qr_codes.map((qr) => ({
      ...qr,
      venue: venueMap.get(qr.venue_id),
    }));
  }

  const supabase = await createClient();
  if (!supabase) {
    const store = await readLocalStore();
    return store.qr_codes.map((qr) => ({
      ...qr,
      venue: venueMap.get(qr.venue_id),
    }));
  }

  const { data, error } = await supabase
    .from("qr_codes")
    .select("*")
    .order("created_at", { ascending: false });

  if (error || !data) {
    const store = await readLocalStore();
    return store.qr_codes.map((qr) => ({
      ...qr,
      venue: venueMap.get(qr.venue_id),
    }));
  }

  return (data as QrCode[]).map((qr) => ({
    ...qr,
    venue: venueMap.get(qr.venue_id),
  }));
}

export async function getQrCodeByCode(code: string): Promise<
  (QrCode & { venue?: Venue }) | null
> {
  const codes = await getQrCodes();
  return codes.find((q) => q.code === code) ?? null;
}

export async function getQrScans(): Promise<
  import("@/lib/qr/scan-stats").QrScanRecord[]
> {
  const venues = await getVenues();
  const qrCodes = await getQrCodes();
  const qrMap = new Map(qrCodes.map((q) => [q.id, q]));
  const venueMap = new Map(venues.map((v) => [v.id, v]));

  if (!isSupabaseConfigured()) {
    const store = await readLocalStore();
    return store.qr_scans.map((scan) => {
      const qr = qrMap.get(scan.qr_code_id);
      const venue = qr ? venueMap.get(qr.venue_id) : undefined;
      return {
        ...scan,
        qr_code: qr?.code,
        venue_id: qr?.venue_id,
        venue_name: venue?.name,
      };
    });
  }

  const supabase = await createClient();
  if (!supabase) {
    const store = await readLocalStore();
    return store.qr_scans.map((scan) => {
      const qr = qrMap.get(scan.qr_code_id);
      const venue = qr ? venueMap.get(qr.venue_id) : undefined;
      return {
        ...scan,
        qr_code: qr?.code,
        venue_id: qr?.venue_id,
        venue_name: venue?.name,
      };
    });
  }

  const { data, error } = await supabase
    .from("qr_scans")
    .select("*")
    .order("scanned_at", { ascending: false });

  if (error || !data) {
    const store = await readLocalStore();
    return store.qr_scans.map((scan) => {
      const qr = qrMap.get(scan.qr_code_id);
      const venue = qr ? venueMap.get(qr.venue_id) : undefined;
      return {
        ...scan,
        qr_code: qr?.code,
        venue_id: qr?.venue_id,
        venue_name: venue?.name,
      };
    });
  }

  return data.map((scan) => {
    const qr = qrMap.get(scan.qr_code_id);
    const venue = qr ? venueMap.get(qr.venue_id) : undefined;
    return {
      id: scan.id,
      qr_code_id: scan.qr_code_id,
      scanned_at: scan.scanned_at,
      user_agent: scan.user_agent,
      qr_code: qr?.code,
      venue_id: qr?.venue_id,
      venue_name: venue?.name,
    };
  });
}

export async function getDashboardStats() {
  const [leads, posts, scans] = await Promise.all([
    getLeads(),
    getAarPosts(),
    getQrScans(),
  ]);

  const converted = leads.filter((l) => l.stage === "converted").length;
  const inPipeline = leads.filter((l) => l.stage !== "converted").length;
  const totalLeadsFromPosts = posts.reduce(
    (sum, p) => sum + p.leads_generated,
    0
  );
  const conversionRate =
    leads.length > 0 ? Math.round((converted / leads.length) * 100) : 0;
  const qrScans7d = getTotalScansInPeriod(scans, 7);
  const health = await checkSupabaseHealth();

  return {
    totalLeads: leads.length,
    inPipeline,
    converted,
    conversionRate,
    totalPosts: posts.length,
    totalLeadsFromPosts,
    qrScans7d,
    usingMockData: !health.connected,
    supabaseConnected: health.connected,
  };
}
