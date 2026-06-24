-- CrewPlay MarTech MVP — Module 2: B2B Demo 沙盒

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

-- Public read for demo preview pages
CREATE POLICY "Public read demo_pages" ON demo_pages
  FOR SELECT TO anon USING (true);
