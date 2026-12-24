-- Player accounts for the CrewPlay mobile app (separate from Supabase Auth,
-- which is reserved for back-office staff).
-- RLS is enabled with NO policies on purpose: only the server, using
-- SUPABASE_SERVICE_ROLE_KEY, can read or write this table.

CREATE TABLE IF NOT EXISTS app_users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL UNIQUE,
  password_hash text NOT NULL,
  name text NOT NULL,
  profile jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE app_users ENABLE ROW LEVEL SECURITY;
