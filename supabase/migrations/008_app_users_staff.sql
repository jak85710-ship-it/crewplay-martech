-- Back-office staff (Supabase Auth users) can sign in to the app with the same
-- Email and password. The app account keeps the Supabase user id so both sides
-- refer to the same person. Players are never created in Supabase Auth.

ALTER TABLE app_users ADD COLUMN IF NOT EXISTS supabase_user_id uuid UNIQUE;
