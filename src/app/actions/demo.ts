"use server";

import { revalidatePath } from "next/cache";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { createClient } from "@/lib/supabase/server";
import { newId, readLocalStore, writeLocalStore } from "@/lib/data/local-store";

function slugify(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^\w\u4e00-\u9fff-]/g, "")
    .slice(0, 40);
}

export async function createDemoPage(input: {
  display_name: string;
  type: "venue" | "host";
  sport: import("@/lib/demo/mock-data").DemoSport;
}) {
  const now = new Date().toISOString();
  const baseSlug = slugify(input.display_name) || "demo";
  const slug = `${baseSlug}-${Date.now().toString(36)}`;

  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    if (!supabase) throw new Error("Supabase unavailable");

    const { data, error } = await supabase
      .from("demo_pages")
      .insert({
        slug,
        display_name: input.display_name,
        type: input.type,
        sport: input.sport,
      })
      .select()
      .single();

    if (error) throw new Error(error.message);
    revalidatePath("/demo");
    return data;
  }

  const store = await readLocalStore();
  const page = {
    id: newId("demo"),
    slug,
    display_name: input.display_name,
    type: input.type,
    sport: input.sport,
    created_at: now,
  };
  store.demo_pages.unshift(page);
  await writeLocalStore(store);
  revalidatePath("/demo");
  return page;
}

export async function deleteDemoPage(id: string) {
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    if (!supabase) throw new Error("Supabase unavailable");
    const { error } = await supabase.from("demo_pages").delete().eq("id", id);
    if (error) throw new Error(error.message);
  } else {
    const store = await readLocalStore();
    store.demo_pages = store.demo_pages.filter((p) => p.id !== id);
    await writeLocalStore(store);
  }

  revalidatePath("/demo");
  return { success: true };
}
