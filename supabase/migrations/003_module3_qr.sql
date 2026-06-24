-- CrewPlay MarTech MVP — Module 3: QR Code 追蹤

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
