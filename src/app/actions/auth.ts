"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isAuthRequired, isStaff } from "@/lib/auth/config";

export async function signIn(formData: FormData) {
  if (!isAuthRequired()) {
    redirect("/");
  }

  const email = formData.get("email") as string;
  const password = formData.get("password") as string;
  const redirectTo = (formData.get("redirect") as string) || "/";

  const supabase = await createClient();
  if (!supabase) throw new Error("Supabase unavailable");

  const { data, error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    return { error: error.message };
  }

  if (!isStaff(data.user)) {
    await supabase.auth.signOut();
    return { error: "這個帳號沒有後台權限，請聯絡管理員" };
  }

  revalidatePath("/", "layout");
  redirect(redirectTo);
}

export async function signOut() {
  const supabase = await createClient();
  if (supabase) {
    await supabase.auth.signOut();
  }
  revalidatePath("/", "layout");
  redirect("/login");
}

export async function getAuthUser() {
  if (!isAuthRequired()) return null;

  const supabase = await createClient();
  if (!supabase) return null;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  return user;
}
