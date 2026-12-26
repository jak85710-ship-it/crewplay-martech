import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Bypasses row level security. Only for public routes that serve one specific record to visitors
 * who are not signed in; back-office code must use the signed-in user's client from ./server.
 */
export function createServiceClient(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return null;
  return createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
}
