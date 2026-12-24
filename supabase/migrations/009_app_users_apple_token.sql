-- Refresh token from Sign in with Apple, kept only so it can be revoked when the
-- account is deleted (App Store guideline 5.1.1(v)). Never exposed to the app.

ALTER TABLE app_users ADD COLUMN IF NOT EXISTS apple_refresh_token text;
