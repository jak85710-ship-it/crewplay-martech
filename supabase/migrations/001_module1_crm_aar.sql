-- CrewPlay MarTech MVP — Module 1: AAR 社群行銷與 CRM
-- Run in Supabase SQL Editor or via supabase db push

-- ─── Enums ───────────────────────────────────────────────────────────────────

CREATE TYPE lead_stage AS ENUM (
  'initial_contact',  -- 初步接觸
  'pain_point',       -- 痛點溝通
  'trial',            -- 開通系統試用
  'converted'         -- 成功轉換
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

-- ─── Tags ────────────────────────────────────────────────────────────────────

CREATE TABLE tags (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name        TEXT NOT NULL UNIQUE,
  slug        TEXT NOT NULL UNIQUE,
  color       TEXT NOT NULL DEFAULT '#FFC107',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── AAR Posts (must exist before leads FK) ──────────────────────────────────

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

-- ─── Leads (CRM Pipeline) ───────────────────────────────────────────────────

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

-- ─── Indexes ───────────────────────────────────────────────────────────────

CREATE INDEX idx_leads_stage ON leads(stage);
CREATE INDEX idx_leads_source ON leads(source);
CREATE INDEX idx_leads_created_at ON leads(created_at DESC);
CREATE INDEX idx_aar_posts_published_at ON aar_posts(published_at DESC);

-- ─── Updated-at trigger ──────────────────────────────────────────────────────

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

-- ─── Seed: default tags ──────────────────────────────────────────────────────

INSERT INTO tags (name, slug, color) VALUES
  ('羽球團主',   'badminton-host',   '#FFC107'),
  ('桌球館老闆', 'table-tennis-owner', '#1E3A5F'),
  ('一般球友',   'player',           '#8B6914'),
  ('場館經營者', 'venue-owner',      '#FFD54F'),
  ('高潛力',     'high-potential',   '#4CAF50');

-- ─── Row Level Security (single-user internal tool) ──────────────────────────
-- Adjust policies when auth is added.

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

-- MVP dev: allow anon read/write (remove in production)
CREATE POLICY "Dev anon access tags" ON tags FOR ALL TO anon USING (true) WITH CHECK (true);
CREATE POLICY "Dev anon access leads" ON leads FOR ALL TO anon USING (true) WITH CHECK (true);
CREATE POLICY "Dev anon access lead_tags" ON lead_tags FOR ALL TO anon USING (true) WITH CHECK (true);
CREATE POLICY "Dev anon access aar_posts" ON aar_posts FOR ALL TO anon USING (true) WITH CHECK (true);
