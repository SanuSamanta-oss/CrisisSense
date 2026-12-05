export type SupportedLanguage =
  | 'english'
  | 'hindi'
  | 'bengali'
  | 'romanized_bengali'
  | 'romanized_hindi'
  | 'mixed'
  | 'unknown';

export type IncidentCategory =
  | 'flood'
  | 'cyclone'
  | 'fire'
  | 'earthquake'
  | 'medical'
  | 'rescue'
  | 'infrastructure'
  | 'other'
  | 'unknown';

export type UrgencyLevel = 'critical' | 'high' | 'medium' | 'low' | 'unknown';
export type PriorityLevel = 'critical' | 'high' | 'medium' | 'low';
export type InjurySeverity = 'unknown' | 'minor' | 'serious' | 'critical';
export type LocationVerificationStatus = 'missing' | 'extracted' | 'device_gps' | 'operator_verified';
export type HumanVerificationStatus =
  | 'needs_verification'
  | 'operator_verified'
  | 'edited_and_verified'
  | 'rejected';

export type ProcessingStatus =
  | 'ai_processed'
  | 'awaiting_ai'
  | 'ai_failed'
  | 'manually_reviewed'
  | 'manually_entered';

export type ResolutionStatus = 'open' | 'in_review' | 'resolved' | 'rejected';

export type ResourceCategory =
  | 'rescue_teams'
  | 'boats'
  | 'ambulances'
  | 'medical_supplies'
  | 'food_and_water'
  | 'temporary_shelters'
  | 'emergency_transport'
  | 'communication_equipment';

export type ResourceAvailabilityStatus = 'available' | 'unavailable' | 'unknown';
export type ResourceApprovalStatus = 'pending_review' | 'approved_suggestion' | 'declined';

export interface ExtractionLocation {
  raw_text: string | null;
  normalized_text: string | null;
  latitude: number | null;
  longitude: number | null;
  verification_status: LocationVerificationStatus;
}

export interface ExtractionInjuries {
  reported: boolean | null;
  severity: InjurySeverity;
  evidence: string[];
}

export interface ExtractionConfidence {
  overall: number;
  language: number;
  location: number;
  people_count: number;
  injuries: number;
  urgency: number;
}

export interface ExtractionResult {
  report_id: string;
  original_message: string;
  language: SupportedLanguage;
  incident_type: IncidentCategory;
  location: ExtractionLocation;
  people_affected: number | null;
  people_trapped: number | null;
  injuries: ExtractionInjuries;
  resources_needed: string[];
  urgency: UrgencyLevel;
  confidence: ExtractionConfidence;
  reason: string;
  evidence: string[];
  missing_information: string[];
  suspicious: boolean;
  needs_human_verification: boolean;
}

export interface AuditFlag {
  code: string;
  severity: 'info' | 'warning' | 'critical';
  message: string;
  field?: string;
}

export interface ResourceSuggestion {
  id: string;
  incident_id: string;
  category: ResourceCategory;
  suggested_quantity: number | null;
  rationale: string;
  supporting_data: string[];
  availability_status: ResourceAvailabilityStatus;
  approval_status: ResourceApprovalStatus;
  reviewed_by?: string | null;
  reviewed_at?: string | null;
}

export interface ResourceInventoryItem {
  id: string;
  category: ResourceCategory;
  unit_name: string;
  total_count: number;
  available_count: number | null;
  availability_status: ResourceAvailabilityStatus;
  base_location: string | null;
  updated_at: string;
}

export interface IncidentEvent {
  id: string;
  incident_id: string;
  event_type:
    | 'report_received'
    | 'ai_extraction_completed'
    | 'ai_extraction_failed'
    | 'priority_assigned'
    | 'human_verified'
    | 'incident_updated'
    | 'incident_merged'
    | 'incident_unmerged'
    | 'incident_rejected'
    | 'incident_resolved';
  actor_type: 'system' | 'ai_pipeline' | 'operator';
  actor_label: string;
  summary: string;
  created_at: string;
}

export interface VerificationDiff {
  id: string;
  incident_id: string;
  operator_label: string;
  action_type: 'confirm' | 'edit' | 'reject' | 'resolve' | 'reopen';
  previous_values: Record<string, unknown>;
  updated_values: Record<string, unknown>;
  notes: string;
  created_at: string;
}

export interface DuplicateCandidate {
  id: string;
  source_incident_id: string;
  candidate_incident_id: string;
  similarity_score: number;
  location_evidence_sufficient: boolean;
  rationale: string;
  status: 'pending_review' | 'merged' | 'dismissed' | 'unmerged';
  created_at: string;
}

export interface IncidentRecord {
  id: string;
  incident_code: string;
  report_id: string;
  original_message: string;
  masked_message: string;
  normalized_summary: string;
  source_channel: 'web_intake' | 'citizen_sms' | 'voice_transcript' | 'bulk_import' | 'simulation' | 'manual_entry';
  processing_status: ProcessingStatus;
  processing_error: string | null;
  language: SupportedLanguage;
  incident_type: IncidentCategory;
  priority: PriorityLevel;
  priority_score: number;
  priority_explanation: string;
  location: ExtractionLocation;
  people_affected: number | null;
  people_trapped: number | null;
  injuries: ExtractionInjuries;
  resources_needed: string[];
  confidence: ExtractionConfidence;
  reason: string;
  evidence: string[];
  missing_information: string[];
  suspicious: boolean;
  needs_human_verification: boolean;
  verification_status: HumanVerificationStatus;
  resolution_status: ResolutionStatus;
  rejection_reason: string | null;
  verified_by: string | null;
  verified_at: string | null;
  resolved_at: string | null;
  audit_passed: boolean;
  audit_flags: AuditFlag[];
  model_identifier: string | null;
  prompt_version: string;
  is_simulation: boolean;
  simulation_session_id: string | null;
  merged_report_ids: string[];
  created_at: string;
  updated_at: string;
}

export interface PromptRegistryEntry {
  agent_name: 'extractor' | 'prioritizer' | 'deduplicator' | 'resource_planner' | 'auditor';
  prompt_version: string;
  prompt_content: string;
  expected_schema_version: string;
  created_at: string;
  is_active: boolean;
}

export interface EvaluationMetrics {
  language_accuracy: number;
  category_accuracy: number;
  people_count_exact_match: number;
  injury_precision: number;
  injury_recall: number;
  location_accuracy: number;
  urgency_accuracy: number;
  critical_false_positive_rate: number;
  duplicate_merge_precision: number;
  schema_validation_rate: number;
  hallucination_rate: number;
}

export interface EvaluationRunResult {
  id: string;
  dataset_version: string;
  dataset_size: number;
  model_identifier: string;
  prompt_versions: Record<string, string>;
  metrics: EvaluationMetrics;
  confusion_matrix: Record<string, Record<string, number>>;
  failure_cases: Array<{
    id: string;
    message: string;
    expected_urgency: string;
    predicted_urgency: string;
    reason: string;
  }>;
  executed_at: string;
}

export interface AuditLogEntry {
  id: string;
  actor_label: string;
  action: string;
  target_type: string;
  target_id: string;
  details: string;
  created_at: string;
}

export interface AppSettings {
  ai_enabled: boolean;
  gemini_model: string;
  confidence_threshold: number;
  auto_flag_missing_location: boolean;
  duplicate_similarity_threshold: number;
  queue_refresh_seconds: number;
  compact_layout: boolean;
  reduced_motion: boolean;
  simulation_mode: boolean;
  pii_masking_enabled: boolean;
  data_retention_days: number;
  operator_name: string;
  operator_role: 'viewer' | 'operator' | 'supervisor' | 'admin';
}
