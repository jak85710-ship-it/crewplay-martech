-- LINE Login for app players: an account can be created with LINE only
-- (no email, no password) and can later add or link the other method.

ALTER TABLE app_users ALTER COLUMN email DROP NOT NULL;
ALTER TABLE app_users ALTER COLUMN password_hash DROP NOT NULL;
ALTER TABLE app_users ADD COLUMN IF NOT EXISTS line_user_id text UNIQUE;
