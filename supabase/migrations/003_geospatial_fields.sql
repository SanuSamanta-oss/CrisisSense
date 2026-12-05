-- ==============================================================================
-- CrisisSense — Geospatial Emergency Intelligence Extension
-- Extends existing incidents table with H3 cell indexing & location provenance.
-- ==============================================================================

ALTER TABLE incidents
  DROP CONSTRAINT IF EXISTS incidents_location_verification_status_check;

ALTER TABLE incidents
  ADD CONSTRAINT incidents_location_verification_status_check
  CHECK (location_verification_status IN ('missing', 'extracted', 'candidate', 'device_gps', 'operator_verified'));

ALTER TABLE incidents
  ADD COLUMN IF NOT EXISTS geocoding_source TEXT,
  ADD COLUMN IF NOT EXISTS location_confidence NUMERIC(4,3),
  ADD COLUMN IF NOT EXISTS h3_cell_res2 TEXT,
  ADD COLUMN IF NOT EXISTS h3_cell_res4 TEXT,
  ADD COLUMN IF NOT EXISTS h3_cell_res7 TEXT,
  ADD COLUMN IF NOT EXISTS admin_hierarchy JSONB NOT NULL DEFAULT '{}'::jsonb;

CREATE INDEX IF NOT EXISTS idx_incidents_h3_res2 ON incidents(h3_cell_res2);
CREATE INDEX IF NOT EXISTS idx_incidents_h3_res4 ON incidents(h3_cell_res4);
CREATE INDEX IF NOT EXISTS idx_incidents_h3_res7 ON incidents(h3_cell_res7);
CREATE INDEX IF NOT EXISTS idx_incidents_lat_lng ON incidents(latitude, longitude) WHERE latitude IS NOT NULL AND longitude IS NOT NULL;
