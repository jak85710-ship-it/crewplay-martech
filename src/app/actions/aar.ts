"use server";

import { revalidatePath } from "next/cache";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { createClient } from "@/lib/supabase/server";
import { newId, readLocalStore, writeLocalStore } from "@/lib/data/local-store";
import type { SocialPlatform } from "@/types/database";

export interface AarPostInput {
  title: string;
  platform: SocialPlatform;
  published_at: string;
  reach_target?: number | null;
  reach_actual?: number | null;
  leads_generated?: number;
  aar_notes?: string | null;
  post_url?: string | null;
}

export async function createAarPost(input: AarPostInput) {
  const now = new Date().toISOString();

  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    if (!supabase) throw new Error("Supabase unavailable");

    const { data, error } = await supabase
      .from("aar_posts")
      .insert({
        title: input.title,
        platform: input.platform,
        published_at: input.published_at,
        reach_target: input.reach_target ?? null,
        reach_actual: input.reach_actual ?? null,
        leads_generated: input.leads_generated ?? 0,
        aar_notes: input.aar_notes ?? null,
        post_url: input.post_url ?? null,
      })
      .select()
      .single();

    if (error) throw new Error(error.message);
    revalidatePath("/");
    revalidatePath("/aar");
    return data;
  }

  const store = await readLocalStore();
  const post = {
    id: newId("post"),
    title: input.title,
    platform: input.platform,
    published_at: input.published_at,
    reach_target: input.reach_target ?? null,
    reach_actual: input.reach_actual ?? null,
    leads_generated: input.leads_generated ?? 0,
    aar_notes: input.aar_notes ?? null,
    post_url: input.post_url ?? null,
    created_at: now,
    updated_at: now,
  };
  store.aar_posts.unshift(post);
  await writeLocalStore(store);
  revalidatePath("/");
  revalidatePath("/aar");
  return post;
}

export async function updateAarPost(id: string, input: Partial<AarPostInput>) {
  const now = new Date().toISOString();

  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    if (!supabase) throw new Error("Supabase unavailable");

    const { error } = await supabase
      .from("aar_posts")
      .update({
        ...(input.title !== undefined && { title: input.title }),
        ...(input.platform !== undefined && { platform: input.platform }),
        ...(input.published_at !== undefined && {
          published_at: input.published_at,
        }),
        ...(input.reach_target !== undefined && {
          reach_target: input.reach_target,
        }),
        ...(input.reach_actual !== undefined && {
          reach_actual: input.reach_actual,
        }),
        ...(input.leads_generated !== undefined && {
          leads_generated: input.leads_generated,
        }),
        ...(input.aar_notes !== undefined && { aar_notes: input.aar_notes }),
        ...(input.post_url !== undefined && { post_url: input.post_url }),
      })
      .eq("id", id);

    if (error) throw new Error(error.message);
    revalidatePath("/");
    revalidatePath("/aar");
    return { success: true };
  }

  const store = await readLocalStore();
  const idx = store.aar_posts.findIndex((p) => p.id === id);
  if (idx === -1) throw new Error("Post not found");

  store.aar_posts[idx] = {
    ...store.aar_posts[idx],
    ...(input.title !== undefined && { title: input.title }),
    ...(input.platform !== undefined && { platform: input.platform }),
    ...(input.published_at !== undefined && {
      published_at: input.published_at,
    }),
    ...(input.reach_target !== undefined && {
      reach_target: input.reach_target ?? null,
    }),
    ...(input.reach_actual !== undefined && {
      reach_actual: input.reach_actual ?? null,
    }),
    ...(input.leads_generated !== undefined && {
      leads_generated: input.leads_generated,
    }),
    ...(input.aar_notes !== undefined && {
      aar_notes: input.aar_notes ?? null,
    }),
    ...(input.post_url !== undefined && { post_url: input.post_url ?? null }),
    updated_at: now,
  };

  await writeLocalStore(store);
  revalidatePath("/");
  revalidatePath("/aar");
  return { success: true };
}

export async function deleteAarPost(id: string) {
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    if (!supabase) throw new Error("Supabase unavailable");
    const { error } = await supabase.from("aar_posts").delete().eq("id", id);
    if (error) throw new Error(error.message);
  } else {
    const store = await readLocalStore();
    store.aar_posts = store.aar_posts.filter((p) => p.id !== id);
    await writeLocalStore(store);
  }

  revalidatePath("/");
  revalidatePath("/aar");
  return { success: true };
}
