export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}

/** Auth is enforced only when Supabase is connected */
export function isAuthRequired(): boolean {
  return isSupabaseConfigured();
}

/** Staff are marked in Supabase Auth app_metadata, which users cannot edit. The database checks the same role. */
export function isStaff(user: { app_metadata?: Record<string, unknown> } | null): boolean {
  return user?.app_metadata?.role === "staff";
}

export function isPublicPath(pathname: string): boolean {
  if (pathname === "/login") return true;
  if (pathname.startsWith("/api/qr/")) return true;
  if (pathname.startsWith("/api/cron/")) return true;
  if (pathname.startsWith("/api/mobile/")) return true;
  if (pathname === "/privacy" || pathname === "/terms" || pathname === "/account-deletion") return true;
  if (pathname === "/app" || pathname.startsWith("/app/")) return true;
  if (/^\/demo\/[^/]+$/.test(pathname)) return true;
  return false;
}
