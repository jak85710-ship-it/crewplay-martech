-- Back-office tables: only staff may read or write them.
--
-- The policies from 001-005 let anyone holding the public anon key, or anyone who signed up,
-- read and change every row. Staff are Supabase Auth users whose app_metadata has role "staff"
-- (users cannot edit app_metadata themselves). Set it on your own account BEFORE running this,
-- see "後台權限" in README.md.
--
-- Public routes (/api/qr/[code], /demo/[slug]) read through the server with the service role key,
-- so deploy the matching code before running this.

BEGIN;

DO $$
DECLARE
  t text;
  p record;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'tags', 'leads', 'lead_tags', 'aar_posts', 'demo_pages', 'app_settings', 'venues', 'qr_codes', 'qr_scans'
  ] LOOP
    FOR p IN SELECT policyname FROM pg_policies WHERE schemaname = 'public' AND tablename = t LOOP
      EXECUTE format('DROP POLICY %I ON public.%I', p.policyname, t);
    END LOOP;

    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format(
      'CREATE POLICY "Staff only" ON public.%I FOR ALL TO authenticated
         USING ((SELECT auth.jwt() -> ''app_metadata'' ->> ''role'') = ''staff'')
         WITH CHECK ((SELECT auth.jwt() -> ''app_metadata'' ->> ''role'') = ''staff'')',
      t
    );
    -- TRUNCATE ignores row level security, so take everything back and grant only what the app uses.
    EXECUTE format('REVOKE ALL ON public.%I FROM anon, authenticated', t);
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON public.%I TO authenticated', t);
  END LOOP;
END $$;

-- Player accounts are only ever read by the server.
REVOKE ALL ON public.app_users FROM anon, authenticated;

-- New tables start closed; grant access explicitly when one needs it.
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM anon, authenticated;

COMMIT;
