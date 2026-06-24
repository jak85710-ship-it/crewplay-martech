"use server";

import { revalidatePath } from "next/cache";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { createClient } from "@/lib/supabase/server";
import {
  getLocalLeadsWithTags,
  newId,
  readLocalStore,
  writeLocalStore,
} from "@/lib/data/local-store";
import type { LeadSource, LeadStage } from "@/types/database";

export interface LeadInput {
  name: string;
  contact?: string;
  source: LeadSource;
  stage: LeadStage;
  notes?: string;
  source_post_id?: string | null;
  tag_ids?: string[];
}

export async function createLead(input: LeadInput) {
  const now = new Date().toISOString();

  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    if (!supabase) throw new Error("Supabase unavailable");

    const { data, error } = await supabase
      .from("leads")
      .insert({
        name: input.name,
        contact: input.contact ?? null,
        source: input.source,
        stage: input.stage,
        notes: input.notes ?? null,
        source_post_id: input.source_post_id ?? null,
      })
      .select()
      .single();

    if (error) throw new Error(error.message);

    if (input.tag_ids?.length) {
      await supabase.from("lead_tags").insert(
        input.tag_ids.map((tag_id) => ({ lead_id: data.id, tag_id }))
      );
    }

    revalidatePath("/");
    revalidatePath("/crm");
    return data;
  }

  const store = await readLocalStore();
  const id = newId("lead");
  store.leads.unshift({
    id,
    name: input.name,
    contact: input.contact ?? null,
    source: input.source,
    stage: input.stage,
    notes: input.notes ?? null,
    source_post_id: input.source_post_id ?? null,
    created_at: now,
    updated_at: now,
    stage_changed_at: now,
  });

  if (input.tag_ids?.length) {
    for (const tag_id of input.tag_ids) {
      store.lead_tags.push({ lead_id: id, tag_id });
    }
  }

  await writeLocalStore(store);
  revalidatePath("/");
  revalidatePath("/crm");
  return store.leads[0];
}

export async function updateLead(id: string, input: Partial<LeadInput>) {
  const now = new Date().toISOString();

  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    if (!supabase) throw new Error("Supabase unavailable");

    const { error } = await supabase
      .from("leads")
      .update({
        ...(input.name !== undefined && { name: input.name }),
        ...(input.contact !== undefined && { contact: input.contact }),
        ...(input.source !== undefined && { source: input.source }),
        ...(input.stage !== undefined && { stage: input.stage }),
        ...(input.notes !== undefined && { notes: input.notes }),
        ...(input.source_post_id !== undefined && {
          source_post_id: input.source_post_id,
        }),
      })
      .eq("id", id);

    if (error) throw new Error(error.message);

    if (input.tag_ids !== undefined) {
      await supabase.from("lead_tags").delete().eq("lead_id", id);
      if (input.tag_ids.length) {
        await supabase.from("lead_tags").insert(
          input.tag_ids.map((tag_id) => ({ lead_id: id, tag_id }))
        );
      }
    }

    revalidatePath("/");
    revalidatePath("/crm");
    return { success: true };
  }

  const store = await readLocalStore();
  const idx = store.leads.findIndex((l) => l.id === id);
  if (idx === -1) throw new Error("Lead not found");

  const existing = store.leads[idx];
  const stageChanged =
    input.stage !== undefined && input.stage !== existing.stage;

  store.leads[idx] = {
    ...existing,
    ...(input.name !== undefined && { name: input.name }),
    ...(input.contact !== undefined && { contact: input.contact ?? null }),
    ...(input.source !== undefined && { source: input.source }),
    ...(input.stage !== undefined && { stage: input.stage }),
    ...(input.notes !== undefined && { notes: input.notes ?? null }),
    ...(input.source_post_id !== undefined && {
      source_post_id: input.source_post_id ?? null,
    }),
    updated_at: now,
    ...(stageChanged && { stage_changed_at: now }),
  };

  if (input.tag_ids !== undefined) {
    store.lead_tags = store.lead_tags.filter((lt) => lt.lead_id !== id);
    for (const tag_id of input.tag_ids) {
      store.lead_tags.push({ lead_id: id, tag_id });
    }
  }

  await writeLocalStore(store);
  revalidatePath("/");
  revalidatePath("/crm");
  return { success: true };
}

export async function updateLeadStage(id: string, stage: LeadStage) {
  return updateLead(id, { stage });
}

export async function deleteLead(id: string) {
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    if (!supabase) throw new Error("Supabase unavailable");
    const { error } = await supabase.from("leads").delete().eq("id", id);
    if (error) throw new Error(error.message);
  } else {
    const store = await readLocalStore();
    store.leads = store.leads.filter((l) => l.id !== id);
    store.lead_tags = store.lead_tags.filter((lt) => lt.lead_id !== id);
    await writeLocalStore(store);
  }

  revalidatePath("/");
  revalidatePath("/crm");
  return { success: true };
}

export async function getLeadsForClient() {
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    if (!supabase) return getLocalLeadsWithTags();
    const { data: leads } = await supabase
      .from("leads")
      .select("*")
      .order("updated_at", { ascending: false });
    const { data: leadTags } = await supabase.from("lead_tags").select("*");
    const { data: tags } = await supabase.from("tags").select("*");
    const tagMap = new Map((tags ?? []).map((t) => [t.id, t]));
    return (leads ?? []).map((lead) => ({
      ...lead,
      tags: (leadTags ?? [])
        .filter((lt) => lt.lead_id === lead.id)
        .map((lt) => tagMap.get(lt.tag_id))
        .filter(Boolean),
    }));
  }
  return getLocalLeadsWithTags();
}
