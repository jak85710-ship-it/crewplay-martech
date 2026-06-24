"use server";

import { revalidatePath } from "next/cache";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { createClient } from "@/lib/supabase/server";
import { newId, readLocalStore, writeLocalStore } from "@/lib/data/local-store";
import { pickTagColor } from "@/lib/tags/colors";

function slugify(name: string): string {
  return (
    name
      .trim()
      .toLowerCase()
      .replace(/\s+/g, "-")
      .replace(/[^\w\u4e00-\u9fff-]/g, "")
      .slice(0, 40) || "tag"
  );
}

export async function createTag(input: { name: string; color?: string }) {
  const name = input.name.trim();
  if (!name) throw new Error("標籤名稱不可為空");

  const slug = slugify(name);
  const color = input.color ?? pickTagColor(name);
  const now = new Date().toISOString();

  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    if (!supabase) throw new Error("Supabase unavailable");

    const { data, error } = await supabase
      .from("tags")
      .insert({ name, slug, color })
      .select()
      .single();

    if (error) throw new Error(error.message);
    revalidatePath("/crm");
    return data;
  }

  const store = await readLocalStore();
  if (store.tags.some((t) => t.name === name || t.slug === slug)) {
    throw new Error("標籤名稱已存在");
  }

  const tag = {
    id: newId("tag"),
    name,
    slug: `${slug}-${Date.now().toString(36)}`,
    color,
    created_at: now,
  };
  store.tags.push(tag);
  await writeLocalStore(store);
  revalidatePath("/crm");
  return tag;
}

export async function updateTag(
  id: string,
  input: { name?: string; color?: string }
) {
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    if (!supabase) throw new Error("Supabase unavailable");

    const updates: Record<string, string> = {};
    if (input.name !== undefined) {
      updates.name = input.name.trim();
      updates.slug = slugify(input.name);
    }
    if (input.color !== undefined) updates.color = input.color;

    const { error } = await supabase.from("tags").update(updates).eq("id", id);
    if (error) throw new Error(error.message);
    revalidatePath("/crm");
    return { success: true };
  }

  const store = await readLocalStore();
  const idx = store.tags.findIndex((t) => t.id === id);
  if (idx === -1) throw new Error("標籤不存在");

  if (input.name !== undefined) {
    const name = input.name.trim();
    if (store.tags.some((t) => t.id !== id && t.name === name)) {
      throw new Error("標籤名稱已存在");
    }
    store.tags[idx].name = name;
  }
  if (input.color !== undefined) {
    store.tags[idx].color = input.color;
  }

  await writeLocalStore(store);
  revalidatePath("/crm");
  return { success: true };
}

export async function deleteTag(id: string) {
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    if (!supabase) throw new Error("Supabase unavailable");

    await supabase.from("lead_tags").delete().eq("tag_id", id);
    const { error } = await supabase.from("tags").delete().eq("id", id);
    if (error) throw new Error(error.message);
  } else {
    const store = await readLocalStore();
    store.tags = store.tags.filter((t) => t.id !== id);
    store.lead_tags = store.lead_tags.filter((lt) => lt.tag_id !== id);
    await writeLocalStore(store);
  }

  revalidatePath("/crm");
  return { success: true };
}
