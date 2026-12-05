-- ==============================================================================
-- CrisisSense — AI Emergency Triage Command Center
-- Initial Normalized Database Schema & Row Level Security (RLS) Policies
-- ==============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Operator Roles & Profiles
CREATE TABLE IF NOT EXISTS operator_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE CHECK (name IN ('viewer', 'operator', 'supervisor', 'admin')),
  description TEXT NOT NULL,
  can_verify BOOLEAN NOT NULL DEFAULT FALSE,
  can_merge BOOLEAN NOT NULL DEFAULT FALSE,
  can_edit_rules BOOLEAN NOT NULL DEFAULT FALSE,
  can_export BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name TEXT NOT NULL,
  badge_code TEXT,
  role_name TEXT NOT NULL DEFAULT 'operator' REFERENCES operator_roles(name),
  preferred_language TEXT NOT NULL DEFAULT 'en' CHECK (preferred_language IN ('en', 'hi', 'bn')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Raw Citizen Reports (Immutable source messages)
CREATE TABLE IF NOT EXISTS reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_code TEXT NOT NULL UNIQUE,
  original_message TEXT NOT NULL,
  source_channel TEXT NOT NULL DEFAULT 'web_intake' CHECK (source_channel IN ('web_intake', 'citizen_sms', 'voice_transcript', 'bulk_import', 'simulation', 'manual_entry')),
  detected_language TEXT NOT NULL DEFAULT 'unknown' CHECK (detected_language IN ('english', 'hindi', 'bengali', 'romanized_bengali', 'romanized_hindi', 'mixed', 'unknown')),
  processing_status TEXT NOT NULL DEFAULT 'awaiting_ai' CHECK (processing_status IN ('ai_processed', 'awaiting_ai', 'ai_failed', 'manually_reviewed', 'manually_entered')),
  processing_error TEXT,
  is_simulation BOOLEAN NOT NULL DEFAULT FALSE,
  simulation_session_id UUID,
  received_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_reports_received_at ON reports(received_at DESC);
CREATE INDEX idx_reports_is_simulation ON reports(is_simulation);
CREATE INDEX idx_reports_processing_status ON reports(processing_status);

-- 3. Incidents (Triage Queue Entities)
CREATE TABLE IF NOT EXISTS incidents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  incident_code TEXT NOT NULL UNIQUE,
  primary_report_id UUID NOT NULL REFERENCES reports(id) ON DELETE RESTRICT,
  incident_type TEXT NOT NULL DEFAULT 'unknown' CHECK (incident_type IN ('flood', 'cyclone', 'fire', 'earthquake', 'medical', 'rescue', 'infrastructure', 'other', 'unknown')),
  priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('critical', 'high', 'medium', 'low')),
  priority_score NUMERIC(5,2) NOT NULL DEFAULT 0,
  priority_explanation TEXT NOT NULL DEFAULT '',
  normalized_summary TEXT NOT NULL DEFAULT '',
  location_raw_text TEXT,
  location_normalized_text TEXT,
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  location_verification_status TEXT NOT NULL DEFAULT 'missing' CHECK (location_verification_status IN ('missing', 'extracted', 'device_gps', 'operator_verified')),
  people_affected INTEGER CHECK (people_affected IS NULL OR people_affected >= 0),
  people_trapped INTEGER CHECK (people_trapped IS NULL OR people_trapped >= 0),
  injuries_reported BOOLEAN,
  injury_severity TEXT NOT NULL DEFAULT 'unknown' CHECK (injury_severity IN ('unknown', 'minor', 'serious', 'critical')),
  verification_status TEXT NOT NULL DEFAULT 'needs_verification' CHECK (verification_status IN ('needs_verification', 'operator_verified', 'edited_and_verified', 'rejected')),
  resolution_status TEXT NOT NULL DEFAULT 'open' CHECK (resolution_status IN ('open', 'in_review', 'resolved', 'rejected')),
  rejection_reason TEXT,
  suspicious BOOLEAN NOT NULL DEFAULT FALSE,
  is_simulation BOOLEAN NOT NULL DEFAULT FALSE,
  simulation_session_id UUID,
  verified_by UUID REFERENCES profiles(id),
  verified_at TIMESTAMPTZ,
  resolved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_incidents_priority_created ON incidents(priority, created_at DESC);
CREATE INDEX idx_incidents_verification_status ON incidents(verification_status);
CREATE INDEX idx_incidents_location_status ON incidents(location_verification_status);
CREATE INDEX idx_incidents_is_simulation ON incidents(is_simulation);

-- 4. Incident <-> Report Join Table (Supports merged reports without losing originals)
CREATE TABLE IF NOT EXISTS incident_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  incident_id UUID NOT NULL REFERENCES incidents(id) ON DELETE CASCADE,
  report_id UUID NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
  link_type TEXT NOT NULL DEFAULT 'primary' CHECK (link_type IN ('primary', 'merged_duplicate')),
  linked_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(incident_id, report_id)
);

-- 5. Incident Activity Timeline Events
CREATE TABLE IF NOT EXISTS incident_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  incident_id UUID NOT NULL REFERENCES incidents(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL CHECK (event_type IN ('report_received', 'ai_extraction_completed', 'ai_extraction_failed', 'priority_assigned', 'human_verified', 'incident_updated', 'incident_merged', 'incident_unmerged', 'incident_rejected', 'incident_resolved')),
  actor_type TEXT NOT NULL DEFAULT 'system' CHECK (actor_type IN ('system', 'ai_pipeline', 'operator')),
  actor_id UUID REFERENCES profiles(id),
  summary TEXT NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_simulation BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_incident_events_incident_id ON incident_events(incident_id, created_at DESC);

-- 6. Prompt Registry (Versioned Prompts)
CREATE TABLE IF NOT EXISTS prompt_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agent_name TEXT NOT NULL CHECK (agent_name IN ('extractor', 'prioritizer', 'deduplicator', 'resource_planner', 'auditor')),
  prompt_version TEXT NOT NULL,
  prompt_content TEXT NOT NULL,
  expected_schema_version TEXT NOT NULL DEFAULT '1.0.0',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(agent_name, prompt_version)
);

-- 7. Extraction Runs (Immutable historical AI outputs)
CREATE TABLE IF NOT EXISTS extraction_runs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id UUID NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
  model_identifier TEXT NOT NULL,
  prompt_version TEXT NOT NULL,
  schema_version TEXT NOT NULL DEFAULT '1.0.0',
  raw_output JSONB,
  validated_output JSONB,
  confidence_overall NUMERIC(4,3),
  schema_valid BOOLEAN NOT NULL DEFAULT FALSE,
  audit_passed BOOLEAN NOT NULL DEFAULT FALSE,
  audit_flags JSONB NOT NULL DEFAULT '[]'::jsonb,
  latency_ms INTEGER,
  error_message TEXT,
  is_simulation BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_extraction_runs_report_id ON extraction_runs(report_id, created_at DESC);

-- 8. Human Verification Actions (Full diff trail)
CREATE TABLE IF NOT EXISTS verification_actions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  incident_id UUID NOT NULL REFERENCES incidents(id) ON DELETE CASCADE,
  operator_id UUID REFERENCES profiles(id),
  operator_label TEXT NOT NULL,
  action_type TEXT NOT NULL CHECK (action_type IN ('confirm', 'edit', 'reject', 'resolve', 'reopen')),
  previous_values JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_values JSONB NOT NULL DEFAULT '{}'::jsonb,
  notes TEXT,
  is_simulation BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. Duplicate Candidates
CREATE TABLE IF NOT EXISTS duplicate_candidates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source_incident_id UUID NOT NULL REFERENCES incidents(id) ON DELETE CASCADE,
  candidate_incident_id UUID NOT NULL REFERENCES incidents(id) ON DELETE CASCADE,
  similarity_score NUMERIC(4,3) NOT NULL,
  location_evidence_sufficient BOOLEAN NOT NULL DEFAULT FALSE,
  rationale TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending_review' CHECK (status IN ('pending_review', 'merged', 'dismissed', 'unmerged')),
  reviewed_by UUID REFERENCES profiles(id),
  reviewed_at TIMESTAMPTZ,
  is_simulation BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (source_incident_id <> candidate_incident_id)
);

-- 10. Resource Inventory & Recommendations (Suggestions only — never auto-dispatched)
CREATE TABLE IF NOT EXISTS resource_inventory (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category TEXT NOT NULL CHECK (category IN ('rescue_teams', 'boats', 'ambulances', 'medical_supplies', 'food_and_water', 'temporary_shelters', 'emergency_transport', 'communication_equipment')),
  unit_name TEXT NOT NULL,
  total_count INTEGER NOT NULL DEFAULT 0,
  available_count INTEGER,
  availability_status TEXT NOT NULL DEFAULT 'unknown' CHECK (availability_status IN ('available', 'unavailable', 'unknown')),
  base_location TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS resource_recommendations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  incident_id UUID NOT NULL REFERENCES incidents(id) ON DELETE CASCADE,
  category TEXT NOT NULL CHECK (category IN ('rescue_teams', 'boats', 'ambulances', 'medical_supplies', 'food_and_water', 'temporary_shelters', 'emergency_transport', 'communication_equipment')),
  suggested_quantity INTEGER,
  rationale TEXT NOT NULL,
  supporting_data JSONB NOT NULL DEFAULT '[]'::jsonb,
  availability_status TEXT NOT NULL DEFAULT 'unknown' CHECK (availability_status IN ('available', 'unavailable', 'unknown')),
  approval_status TEXT NOT NULL DEFAULT 'pending_review' CHECK (approval_status IN ('pending_review', 'approved_suggestion', 'declined')),
  reviewed_by UUID REFERENCES profiles(id),
  reviewed_at TIMESTAMPTZ,
  is_simulation BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. Simulation Sessions & Events (Strictly separated from operational records)
CREATE TABLE IF NOT EXISTS simulation_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  scenario TEXT NOT NULL CHECK (scenario IN ('severe_flooding', 'cyclone_landfall', 'urban_fire', 'earthquake')),
  status TEXT NOT NULL DEFAULT 'idle' CHECK (status IN ('idle', 'running', 'paused', 'completed')),
  playback_speed NUMERIC(3,1) NOT NULL DEFAULT 1.0,
  current_step INTEGER NOT NULL DEFAULT 0,
  total_steps INTEGER NOT NULL DEFAULT 0,
  started_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS simulation_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES simulation_sessions(id) ON DELETE CASCADE,
  step_index INTEGER NOT NULL,
  event_payload JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 12. Evaluation Runs (Trust & Reliability Center)
CREATE TABLE IF NOT EXISTS evaluation_runs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  dataset_version TEXT NOT NULL,
  dataset_size INTEGER NOT NULL,
  model_identifier TEXT NOT NULL,
  prompt_versions JSONB NOT NULL,
  metrics JSONB NOT NULL,
  confusion_matrix JSONB NOT NULL DEFAULT '{}'::jsonb,
  failure_cases JSONB NOT NULL DEFAULT '[]'::jsonb,
  executed_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 13. Security & System Audit Logs
CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES profiles(id),
  actor_label TEXT NOT NULL,
  action TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id TEXT,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_audit_logs_created_at ON audit_logs(created_at DESC);

-- ==============================================================================
-- Row Level Security (RLS)
-- ==============================================================================

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE incidents ENABLE ROW LEVEL SECURITY;
ALTER TABLE incident_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE incident_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE extraction_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE verification_actions ENABLE ROW LEVEL SECURITY;
ALTER TABLE duplicate_candidates ENABLE ROW LEVEL SECURITY;
ALTER TABLE resource_recommendations ENABLE ROW LEVEL SECURITY;
ALTER TABLE resource_inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE simulation_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE simulation_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE prompt_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE evaluation_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- Authenticated operators can read operational & simulation tables
CREATE POLICY "Authenticated read incidents" ON incidents
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Authenticated read reports" ON reports
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Operators insert incidents" ON incidents
  FOR INSERT TO authenticated
  WITH CHECK (EXISTS (
    SELECT 1 FROM profiles p
    JOIN operator_roles r ON p.role_name = r.name
    WHERE p.id = auth.uid() AND p.is_active AND r.can_verify
  ));

CREATE POLICY "Operators update incidents" ON incidents
  FOR UPDATE TO authenticated
  USING (EXISTS (
    SELECT 1 FROM profiles p
    JOIN operator_roles r ON p.role_name = r.name
    WHERE p.id = auth.uid() AND p.is_active AND r.can_verify
  ));

CREATE POLICY "Users read own profile" ON profiles
  FOR SELECT TO authenticated USING (auth.uid() = id);

CREATE POLICY "Admins read audit logs" ON audit_logs
  FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM profiles p
    WHERE p.id = auth.uid() AND p.role_name IN ('supervisor', 'admin')
  ));

-- Seed default roles
INSERT INTO operator_roles (name, description, can_verify, can_merge, can_edit_rules, can_export) VALUES
  ('viewer', 'Read-only control room observer', FALSE, FALSE, FALSE, FALSE),
  ('operator', 'Standard triage operator who can verify, edit, and reject reports', TRUE, TRUE, FALSE, TRUE),
  ('supervisor', 'Shift supervisor who can review audit logs and manage triage thresholds', TRUE, TRUE, TRUE, TRUE),
  ('admin', 'System administrator with full configuration access', TRUE, TRUE, TRUE, TRUE)
ON CONFLICT (name) DO NOTHING;
