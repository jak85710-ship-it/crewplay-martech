-- App settings (stale thresholds, weekly report push log, etc.)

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

-- Update default tag colors to CrewPlay brand palette
UPDATE tags SET color = '#00aeef' WHERE slug = 'badminton-host';
UPDATE tags SET color = '#163356' WHERE slug = 'table-tennis-owner';
UPDATE tags SET color = '#1e4976' WHERE slug = 'player';
UPDATE tags SET color = '#0284c7' WHERE slug = 'venue-owner';
