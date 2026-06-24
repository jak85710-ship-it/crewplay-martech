-- Add sport column to demo_pages for dynamic demo content

CREATE TYPE demo_sport AS ENUM ('badminton', 'table_tennis', 'basketball', 'other');

ALTER TABLE demo_pages
  ADD COLUMN IF NOT EXISTS sport demo_sport NOT NULL DEFAULT 'badminton';
