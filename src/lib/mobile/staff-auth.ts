import { createClient } from "@supabase/supabase-js";
import { getAccountStore, type AppUser } from "@/lib/mobile/accounts";

export interface StaffIdentity {
  supabaseUserId: string;
  email: string;
  name: string;
}

const nameFrom = (email: string, metadata: Record<string, unknown> | undefined) => {
  const named = typeof metadata?.name === "string" ? metadata.name : typeof metadata?.full_name === "string" ? metadata.full_name : "";
  return (named || email.split("@")[0]).trim().slice(0, 40) || "CrewPlay 團隊";
};

/**
 * Local-only stand-in for Supabase Auth, enabled by STAFF_AUTH_MOCK_USERS="email:password,..."
 * when Supabase is not configured and not in production.
 */
function mockStaff(email: string, password: string): StaffIdentity | null {
  const entry = (process.env.STAFF_AUTH_MOCK_USERS ?? "")
    .split(",")
    .map((pair) => pair.trim().split(":"))
    .find(([e, p]) => e?.toLowerCase() === email && p === password);
  return entry ? { supabaseUserId: `00000000-0000-4000-8000-${Buffer.from(email).toString("hex").slice(0, 12).padEnd(12, "0")}`, email, name: nameFrom(email, undefined) } : null;
}

/** Checks the same Email and password the web back office uses. Returns null for anything but a valid login. */
export async function verifyStaffLogin(email: string, password: string): Promise<StaffIdentity | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    return process.env.NODE_ENV !== "production" ? mockStaff(email, password) : null;
  }

  // A throwaway client: no cookies and no stored session, so this never signs anyone in to the web app.
  const supabase = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data.user?.email) {
    if (error && error.status !== 400) console.error("staff login check failed", error.message);
    return null;
  }
  return {
    supabaseUserId: data.user.id,
    email: data.user.email.toLowerCase(),
    name: nameFrom(data.user.email, data.user.user_metadata),
  };
}

/**
 * Finds or creates the app account for a verified staff member.
 * An app account that merely registered the same email earlier is removed: the email was
 * never verified there, so whoever registered first must not keep access to a staff identity.
 */
export async function resolveStaffAccount(staff: StaffIdentity): Promise<AppUser> {
  const store = getAccountStore();
  const linked = await store.findBySupabaseId(staff.supabaseUserId);
  if (linked) return linked;

  const sameEmail = await store.findByEmail(staff.email);
  if (sameEmail) await store.deleteById(sameEmail.id);

  return store.create({ name: staff.name, email: staff.email, supabaseUserId: staff.supabaseUserId });
}
