"use server";

import { revalidatePath } from "next/cache";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";
import { newId, readLocalStore, writeLocalStore } from "@/lib/data/local-store";

function generateCode(): string {
  return crypto.randomUUID().slice(0, 8);
}

export async function createVenue(input: {
  name: string;
  sport: string;
  city: string;
}) {
  const now = new Date().toISOString();

  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    if (!supabase) throw new Error("Supabase unavailable");

    const { data, error } = await supabase
      .from("venues")
      .insert(input)
      .select()
      .single();

    if (error) throw new Error(error.message);
    revalidatePath("/qr");
    return data;
  }

  const store = await readLocalStore();
  const venue = {
    id: newId("venue"),
    ...input,
    created_at: now,
  };
  store.venues.push(venue);
  await writeLocalStore(store);
  revalidatePath("/qr");
  return venue;
}

export async function createQrCode(input: {
  venue_id: string;
  destination_type: "website" | "line";
}) {
  const now = new Date().toISOString();
  const code = generateCode();

  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    if (!supabase) throw new Error("Supabase unavailable");

    const { data, error } = await supabase
      .from("qr_codes")
      .insert({ ...input, code, scan_count: 0 })
      .select()
      .single();

    if (error) throw new Error(error.message);
    revalidatePath("/qr");
    return data;
  }

  const store = await readLocalStore();
  const qr = {
    id: newId("qr"),
    venue_id: input.venue_id,
    code,
    destination_type: input.destination_type,
    scan_count: 0,
    created_at: now,
  };
  store.qr_codes.unshift(qr);
  await writeLocalStore(store);
  revalidatePath("/qr");
  return qr;
}

export async function recordQrScan(
  code: string,
  userAgent: string | null
): Promise<{ redirectUrl: string } | null> {
  const siteUrl =
    process.env.NEXT_PUBLIC_CREWPLAY_SITE_URL ?? "https://www.crewplay.tw";
  const lineUrl =
    process.env.NEXT_PUBLIC_LINE_OA_URL ?? "https://line.me/R/ti/p/@crewplay";

  if (isSupabaseConfigured()) {
    const supabase = createServiceClient();
    if (!supabase) {
      console.error("QR scan failed: SUPABASE_SERVICE_ROLE_KEY is not set");
      return null;
    }

    const { data: qr } = await supabase
      .from("qr_codes")
      .select("*, venues(name, city, sport)")
      .eq("code", code)
      .single();

    if (!qr) return null;

    await supabase.from("qr_scans").insert({
      qr_code_id: qr.id,
      user_agent: userAgent,
    });

    await supabase
      .from("qr_codes")
      .update({ scan_count: (qr.scan_count ?? 0) + 1 })
      .eq("id", qr.id);

    const venue = qr.venues as { name: string; city: string; sport: string };
    const utm = buildUtmParams(venue.name, code);
    const base =
      qr.destination_type === "line" ? lineUrl : siteUrl;
    return { redirectUrl: `${base}?${utm}` };
  }

  const store = await readLocalStore();
  const qr = store.qr_codes.find((q) => q.code === code);
  if (!qr) return null;

  const venue = store.venues.find((v) => v.id === qr.venue_id);
  if (!venue) return null;

  store.qr_scans.push({
    id: newId("scan"),
    qr_code_id: qr.id,
    scanned_at: new Date().toISOString(),
    user_agent: userAgent,
  });

  const qrIdx = store.qr_codes.findIndex((q) => q.id === qr.id);
  store.qr_codes[qrIdx] = {
    ...qr,
    scan_count: qr.scan_count + 1,
  };

  await writeLocalStore(store);

  const utm = buildUtmParams(venue.name, code);
  const base = qr.destination_type === "line" ? lineUrl : siteUrl;
  return { redirectUrl: `${base}?${utm}` };
}

function buildUtmParams(venueName: string, code: string): string {
  const params = new URLSearchParams({
    utm_source: "offline_qr",
    utm_medium: "venue_standee",
    utm_campaign: "b2b2c_launch",
    utm_content: venueName,
    ref: code,
  });
  return params.toString();
}

export async function deleteQrCode(id: string) {
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    if (!supabase) throw new Error("Supabase unavailable");
    await supabase.from("qr_scans").delete().eq("qr_code_id", id);
    const { error } = await supabase.from("qr_codes").delete().eq("id", id);
    if (error) throw new Error(error.message);
  } else {
    const store = await readLocalStore();
    store.qr_codes = store.qr_codes.filter((q) => q.id !== id);
    store.qr_scans = store.qr_scans.filter((s) => s.qr_code_id !== id);
    await writeLocalStore(store);
  }

  revalidatePath("/qr");
  return { success: true };
}
