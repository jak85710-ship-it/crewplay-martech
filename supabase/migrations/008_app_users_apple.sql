-- Sign in with Apple for app players. Accounts are matched by Apple's stable
-- user id (the token "sub"), never by email, because Apple may hide the email.

ALTER TABLE app_users ADD COLUMN IF NOT EXISTS apple_user_id text UNIQUE;
