-- ═══════════════════════════════════════════════════════════════════════════
-- CrewPlay MarTech — 一次執行全部資料庫設定
-- 用法：Supabase Dashboard → SQL Editor → 貼上「整份」此檔 → Run
-- 注意：不要只貼檔名！要貼下面的 SQL 程式碼。
-- ═══════════════════════════════════════════════════════════════════════════

-- ─── 001 Module 1: CRM & AAR ───────────────────────────────────────────────

CREATE TYPE lead_stage AS ENUM (
  'initial_contact',
  'pain_point',
  'trial',
  'converted'
);

CREATE TYPE lead_source AS ENUM (
  'facebook',
  'instagram',
  'referral',
  'offline',
  'other'
);

CREATE TYPE social_platform AS ENUM (
  'facebook',
  'instagram',
  'both'
);

CREATE TABLE tags (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name        TEXT NOT NULL UNIQUE,
  slug        TEXT NOT NULL UNIQUE,
  color       TEXT NOT NULL DEFAULT '#00aeef',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE aar_posts (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title            TEXT NOT NULL,
  platform         social_platform NOT NULL DEFAULT 'both',
  published_at     DATE NOT NULL,
  reach_target     INTEGER,
  reach_actual     INTEGER,
  leads_generated  INTEGER NOT NULL DEFAULT 0,
  aar_notes        TEXT,
  post_url         TEXT,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE leads (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name             TEXT NOT NULL,
  contact          TEXT,
  source           lead_source NOT NULL DEFAULT 'facebook',
  stage            lead_stage NOT NULL DEFAULT 'initial_contact',
  notes            TEXT,
  source_post_id   UUID REFERENCES aar_posts(id) ON DELETE SET NULL,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  stage_changed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE lead_tags (
  lead_id  UUID NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  tag_id   UUID NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
  PRIMARY KEY (lead_id, tag_id)
);

CREATE INDEX idx_leads_stage ON leads(stage);
CREATE INDEX idx_leads_source ON leads(source);
CREATE INDEX idx_leads_created_at ON leads(created_at DESC);
CREATE INDEX idx_aar_posts_published_at ON aar_posts(published_at DESC);

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER leads_updated_at
  BEFORE UPDATE ON leads
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER aar_posts_updated_at
  BEFORE UPDATE ON aar_posts
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE OR REPLACE FUNCTION set_stage_changed_at()
RETURNS TRIGGER AS $$
BEGIN
  IF OLD.stage IS DISTINCT FROM NEW.stage THEN
    NEW.stage_changed_at = NOW();
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER leads_stage_changed_at
  BEFORE UPDATE ON leads
  FOR EACH ROW EXECUTE FUNCTION set_stage_changed_at();

INSERT INTO tags (name, slug, color) VALUES
  ('羽球團主',   'badminton-host',     '#00aeef'),
  ('桌球館老闆', 'table-tennis-owner', '#163356'),
  ('一般球友',   'player',             '#1e4976'),
  ('場館經營者', 'venue-owner',        '#0284c7'),
  ('高潛力',     'high-potential',     '#4CAF50');

ALTER TABLE tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE lead_tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE aar_posts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all for authenticated" ON tags
  FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Allow all for authenticated" ON leads
  FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Allow all for authenticated" ON lead_tags
  FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Allow all for authenticated" ON aar_posts
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Dev anon access tags" ON tags FOR ALL TO anon USING (true) WITH CHECK (true);
CREATE POLICY "Dev anon access leads" ON leads FOR ALL TO anon USING (true) WITH CHECK (true);
CREATE POLICY "Dev anon access lead_tags" ON lead_tags FOR ALL TO anon USING (true) WITH CHECK (true);
CREATE POLICY "Dev anon access aar_posts" ON aar_posts FOR ALL TO anon USING (true) WITH CHECK (true);

-- ─── 002 Module 2: Demo ────────────────────────────────────────────────────

CREATE TYPE demo_type AS ENUM ('venue', 'host');

CREATE TABLE demo_pages (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug         TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL,
  type         demo_type NOT NULL DEFAULT 'venue',
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_demo_pages_slug ON demo_pages(slug);

ALTER TABLE demo_pages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all for authenticated" ON demo_pages
  FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Dev anon access demo_pages" ON demo_pages
  FOR ALL TO anon USING (true) WITH CHECK (true);
CREATE POLICY "Public read demo_pages" ON demo_pages
  FOR SELECT TO anon USING (true);

-- ─── 003 Module 3: QR ──────────────────────────────────────────────────────

CREATE TYPE qr_destination AS ENUM ('website', 'line');

CREATE TABLE venues (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name        TEXT NOT NULL,
  sport       TEXT NOT NULL DEFAULT '羽球',
  city        TEXT NOT NULL DEFAULT '',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE qr_codes (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  venue_id          UUID NOT NULL REFERENCES venues(id) ON DELETE CASCADE,
  code              TEXT NOT NULL UNIQUE,
  destination_type  qr_destination NOT NULL DEFAULT 'website',
  scan_count        INTEGER NOT NULL DEFAULT 0,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE qr_scans (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  qr_code_id  UUID NOT NULL REFERENCES qr_codes(id) ON DELETE CASCADE,
  scanned_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  user_agent  TEXT
);

CREATE INDEX idx_qr_codes_code ON qr_codes(code);
CREATE INDEX idx_qr_codes_venue ON qr_codes(venue_id);
CREATE INDEX idx_qr_scans_qr_code ON qr_scans(qr_code_id);
CREATE INDEX idx_qr_scans_scanned_at ON qr_scans(scanned_at DESC);

ALTER TABLE venues ENABLE ROW LEVEL SECURITY;
ALTER TABLE qr_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE qr_scans ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all venues" ON venues FOR ALL TO anon USING (true) WITH CHECK (true);
CREATE POLICY "Allow all qr_codes" ON qr_codes FOR ALL TO anon USING (true) WITH CHECK (true);
CREATE POLICY "Allow all qr_scans" ON qr_scans FOR ALL TO anon USING (true) WITH CHECK (true);

INSERT INTO venues (name, sport, city) VALUES
  ('A 羽球館', '羽球', '台北市'),
  ('B 桌球館', '桌球', '新北市');

-- ─── 004 Demo sport ────────────────────────────────────────────────────────

CREATE TYPE demo_sport AS ENUM ('badminton', 'table_tennis', 'basketball', 'other');

ALTER TABLE demo_pages
  ADD COLUMN IF NOT EXISTS sport demo_sport NOT NULL DEFAULT 'badminton';

-- ─── 005 App settings ──────────────────────────────────────────────────────

CREATE TABLE app_settings (
  key        TEXT PRIMARY KEY,
  value      JSONB NOT NULL DEFAULT '{}',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER app_settings_updated_at
  BEFORE UPDATE ON app_settings
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

ALTER TABLE app_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all for authenticated" ON app_settings
  FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Dev anon access app_settings" ON app_settings
  FOR ALL TO anon USING (true) WITH CHECK (true);

-- 完成
SELECT 'CrewPlay MarTech 資料庫設定完成！' AS message;
