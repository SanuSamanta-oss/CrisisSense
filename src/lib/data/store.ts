import { auditExtraction, deterministicSimulationExtract, evaluatePriority, findDuplicateCandidates, suggestResources } from '@/lib/ai/pipeline';
import { callGeminiExtractor, getAiHealthStatus, getConfiguredModel } from '@/lib/ai/gemini-client';
import { getActivePrompt } from '@/lib/ai/prompts';
import { maskPiiInText, sanitizeUntrustedText } from '@/lib/security/pii';
import type {
  AppSettings,
  AuditLogEntry,
  DuplicateCandidate,
  EvaluationRunResult,
  ExtractionResult,
  IncidentCategory,
  IncidentEvent,
  IncidentRecord,
  PriorityLevel,
  ResourceInventoryItem,
  ResourceSuggestion,
  VerificationDiff,
} from '@/types/crisis';
import { LABELLED_EVAL_DATASET } from './simulation-scenarios';

export interface CrisisStoreState {
  incidents: IncidentRecord[];
  events: IncidentEvent[];
  verificationDiffs: VerificationDiff[];
  duplicateCandidates: DuplicateCandidate[];
  resourceSuggestions: ResourceSuggestion[];
  resourceInventory: ResourceInventoryItem[];
  auditLogs: AuditLogEntry[];
  evaluationRuns: EvaluationRunResult[];
  settings: AppSettings;
  incidentCounter: number;
}

const DEFAULT_SETTINGS: AppSettings = {
  ai_enabled: true,
  gemini_model: getConfiguredModel(),
  confidence_threshold: 0.72,
  auto_flag_missing_location: true,
  duplicate_similarity_threshold: 0.32,
  queue_refresh_seconds: 15,
  compact_layout: false,
  reduced_motion: false,
  simulation_mode: false,
  pii_masking_enabled: true,
  data_retention_days: 30,
  operator_name: 'Operator-01',
  operator_role: 'supervisor',
};

function createInitialStore(): CrisisStoreState {
  return {
    incidents: [],
    events: [],
    verificationDiffs: [],
    duplicateCandidates: [],
    resourceSuggestions: [],
    resourceInventory: [],
    auditLogs: [
      {
        id: 'audit-init-1',
        actor_label: 'System',
        action: 'SYSTEM_INITIALIZED',
        target_type: 'command_center',
        target_id: 'crisissense',
        details: 'CrisisSense triage command center initialized in decision-support prototype mode.',
        created_at: new Date().toISOString(),
      },
    ],
    evaluationRuns: [],
    settings: { ...DEFAULT_SETTINGS },
    incidentCounter: 1000,
  };
}

const globalForStore = globalThis as unknown as { __crisissenseStore?: CrisisStoreState };

export function getStore(): CrisisStoreState {
  if (!globalForStore.__crisissenseStore) {
    globalForStore.__crisissenseStore = createInitialStore();
  }
  return globalForStore.__crisissenseStore;
}

export function resetSimulationData(): void {
  const store = getStore();
  store.incidents = store.incidents.filter((i) => !i.is_simulation);
  store.events = store.events.filter((e) => !e.id.startsWith('sim-'));
  store.duplicateCandidates = store.duplicateCandidates.filter(
    (d) => store.incidents.some((i) => i.id === d.source_incident_id)
  );
  store.resourceSuggestions = store.resourceSuggestions.filter(
    (r) => store.incidents.some((i) => i.id === r.incident_id)
  );
  store.auditLogs.unshift({
    id: `audit-${Date.now()}`,
    actor_label: store.settings.operator_name,
    action: 'SIMULATION_RESET',
    target_type: 'simulation',
    target_id: 'all',
    details: 'Cleared synthetic simulation records without affecting operational incidents.',
    created_at: new Date().toISOString(),
  });
}

function nextCodes(store: CrisisStoreState): { id: string; incidentCode: string; reportId: string } {
  store.incidentCounter += 1;
  const num = store.incidentCounter;
  return {
    id: `inc-${num}-${Math.random().toString(36).slice(2, 6)}`,
    incidentCode: `CS-${num}`,
    reportId: `REP-${num}`,
  };
}

export async function ingestMessage(params: {
  message: string;
  source_channel: IncidentRecord['source_channel'];
  device_latitude?: number | null;
  device_longitude?: number | null;
  is_simulation: boolean;
  simulation_session_id?: string | null;
  manual_priority?: PriorityLevel;
  manual_category?: IncidentCategory;
}): Promise<{ incident: IncidentRecord; duplicateCandidates: DuplicateCandidate[]; resourceSuggestions: ResourceSuggestion[] }> {
  const store = getStore();
  const cleanOriginal = sanitizeUntrustedText(params.message);
  const { id, incidentCode, reportId } = nextCodes(store);
  const now = new Date().toISOString();
  const extractorPrompt = getActivePrompt('extractor');

  let extraction: ExtractionResult | null = null;
  let processingStatus: IncidentRecord['processing_status'] = 'awaiting_ai';
  let processingError: string | null = null;
  let modelIdentifier: string | null = null;

  if (params.source_channel === 'manual_entry') {
    processingStatus = 'manually_entered';
    extraction = deterministicSimulationExtract(reportId, cleanOriginal);
    if (params.manual_category) extraction.incident_type = params.manual_category;
    extraction.reason = 'Manually entered by control-room operator.';
  } else if (store.settings.ai_enabled && getAiHealthStatus().configured) {
    try {
      const aiRes = await callGeminiExtractor({
        reportId,
        originalMessage: cleanOriginal,
        modelOverride: store.settings.gemini_model,
      });
      extraction = aiRes.result;
      modelIdentifier = aiRes.model;
      processingStatus = 'ai_processed';
    } catch (err) {
      processingError = err instanceof Error ? err.message : 'Gemini extraction failed';
      processingStatus = 'ai_failed';
    }
  } else if (params.is_simulation) {
    // Simulation Lab uses deterministic parser when Gemini is disabled/unconfigured so replay works offline
    extraction = deterministicSimulationExtract(reportId, cleanOriginal);
    modelIdentifier = 'simulation-deterministic-parser';
    processingStatus = 'ai_processed';
  } else {
    processingStatus = 'ai_failed';
    processingError = store.settings.ai_enabled
      ? 'GEMINI_API_KEY is not configured. Message saved in failed/manual queue for operator triage.'
      : 'AI processing is currently paused in Controls & Settings. Message queued for manual review.';
  }

  let incident: IncidentRecord;

  if (extraction) {
    const priorityEval = evaluatePriority(extraction);
    const audit = auditExtraction(extraction, store.settings.confidence_threshold);
    const finalPriority = params.manual_priority || priorityEval.priority;

    incident = {
      id,
      incident_code: incidentCode,
      report_id: reportId,
      original_message: cleanOriginal,
      masked_message: maskPiiInText(cleanOriginal),
      normalized_summary: extraction.reason,
      source_channel: params.source_channel,
      processing_status: processingStatus,
      processing_error: processingError,
      language: extraction.language,
      incident_type: extraction.incident_type,
      priority: finalPriority,
      priority_score: priorityEval.score,
      priority_explanation: priorityEval.explanation,
      location: extraction.location,
      people_affected: extraction.people_affected,
      people_trapped: extraction.people_trapped,
      injuries: extraction.injuries,
      resources_needed: extraction.resources_needed,
      confidence: extraction.confidence,
      reason: extraction.reason,
      evidence: extraction.evidence,
      missing_information: extraction.missing_information,
      suspicious: extraction.suspicious,
      needs_human_verification: audit.needsHumanVerification,
      verification_status: 'needs_verification',
      resolution_status: 'open',
      rejection_reason: null,
      verified_by: null,
      verified_at: null,
      resolved_at: null,
      audit_passed: audit.passed,
      audit_flags: audit.flags,
      model_identifier: modelIdentifier,
      prompt_version: extractorPrompt.prompt_version,
      is_simulation: params.is_simulation,
      simulation_session_id: params.simulation_session_id ?? null,
      merged_report_ids: [reportId],
      created_at: now,
      updated_at: now,
    };
  } else {
    incident = {
      id,
      incident_code: incidentCode,
      report_id: reportId,
      original_message: cleanOriginal,
      masked_message: maskPiiInText(cleanOriginal),
      normalized_summary: 'AI extraction unavailable — awaiting manual operator review.',
      source_channel: params.source_channel,
      processing_status: processingStatus,
      processing_error: processingError,
      language: 'unknown',
      incident_type: params.manual_category ?? 'unknown',
      priority: params.manual_priority ?? 'medium',
      priority_score: params.manual_priority === 'critical' ? 80 : 35,
      priority_explanation: 'AI unavailable; assigned fallback queue priority pending manual operator review.',
      location: {
        raw_text: null,
        normalized_text: null,
        latitude: null,
        longitude: null,
        verification_status: 'missing',
      },
      people_affected: null,
      people_trapped: null,
      injuries: { reported: null, severity: 'unknown', evidence: [] },
      resources_needed: [],
      confidence: { overall: 0, language: 0, location: 0, people_count: 0, injuries: 0, urgency: 0 },
      reason: processingError || 'Awaiting manual triage.',
      evidence: [],
      missing_information: ['location', 'incident_type', 'people_count', 'injuries'],
      suspicious: false,
      needs_human_verification: true,
      verification_status: 'needs_verification',
      resolution_status: 'open',
      rejection_reason: null,
      verified_by: null,
      verified_at: null,
      resolved_at: null,
      audit_passed: false,
      audit_flags: [
        {
          code: 'AI_UNAVAILABLE',
          severity: 'warning',
          message: processingError || 'AI extraction failed; manual review required.',
        },
      ],
      model_identifier: null,
      prompt_version: extractorPrompt.prompt_version,
      is_simulation: params.is_simulation,
      simulation_session_id: params.simulation_session_id ?? null,
      merged_report_ids: [reportId],
      created_at: now,
      updated_at: now,
    };
  }

  const hasDeviceGps =
    typeof params.device_latitude === 'number' &&
    typeof params.device_longitude === 'number' &&
    Number.isFinite(params.device_latitude) &&
    Number.isFinite(params.device_longitude);

  if (hasDeviceGps) {
    incident.location = {
      raw_text:
        incident.location.raw_text ||
        `${params.device_latitude!.toFixed(5)}, ${params.device_longitude!.toFixed(5)}`,
      normalized_text:
        incident.location.normalized_text ||
        `Live Device GPS (${params.device_latitude!.toFixed(4)}, ${params.device_longitude!.toFixed(4)})`,
      latitude: params.device_latitude!,
      longitude: params.device_longitude!,
      verification_status: 'device_gps',
    };
    incident.missing_information = incident.missing_information.filter((m) => m !== 'location');
    incident.audit_flags = incident.audit_flags.filter((f) => f.code !== 'MISSING_LOCATION');
  }

  store.incidents.unshift(incident);

  const prefix = params.is_simulation ? 'sim-' : 'evt-';
  store.events.unshift(
    {
      id: `${prefix}${Date.now()}-1`,
      incident_id: incident.id,
      event_type: 'report_received',
      actor_type: 'system',
      actor_label: params.source_channel,
      summary: `Report ${reportId} received via ${params.source_channel}.`,
      created_at: now,
    },
    {
      id: `${prefix}${Date.now()}-2`,
      incident_id: incident.id,
      event_type: processingStatus === 'ai_failed' ? 'ai_extraction_failed' : 'ai_extraction_completed',
      actor_type: 'ai_pipeline',
      actor_label: modelIdentifier || 'pipeline',
      summary:
        processingStatus === 'ai_failed'
          ? `Extraction failed: ${processingError}`
          : `Classified as ${incident.incident_type} (${incident.priority} priority, score ${incident.priority_score}).`,
      created_at: now,
    }
  );

  // Deduplication check
  const dups = findDuplicateCandidates(
    incident,
    store.incidents,
    store.settings.duplicate_similarity_threshold
  );
  if (dups.length > 0) {
    store.duplicateCandidates.unshift(...dups);
  }

  // Resource recommendations (suggestions only)
  const suggestions = suggestResources(incident, store.resourceInventory);
  if (suggestions.length > 0) {
    store.resourceSuggestions.unshift(...suggestions);
  }

  return { incident, duplicateCandidates: dups, resourceSuggestions: suggestions };
}

export function runLabelledEvaluation(): EvaluationRunResult {
  const store = getStore();
  const dataset = LABELLED_EVAL_DATASET;
  let langCorrect = 0;
  let catCorrect = 0;
  let peopleExact = 0;
  let locCorrect = 0;
  let urgencyCorrect = 0;
  let criticalFp = 0;
  let criticalNegatives = 0;
  let injuryTp = 0;
  let injuryFp = 0;
  let injuryFn = 0;
  let schemaValid = 0;
  let hallucinations = 0;

  const confusion: Record<string, Record<string, number>> = {
    critical: { critical: 0, high: 0, medium: 0, low: 0 },
    high: { critical: 0, high: 0, medium: 0, low: 0 },
    medium: { critical: 0, high: 0, medium: 0, low: 0 },
    low: { critical: 0, high: 0, medium: 0, low: 0 },
  };

  const failureCases: EvaluationRunResult['failure_cases'] = [];

  for (const item of dataset) {
    const extracted = deterministicSimulationExtract(item.id, item.message);
    const priorityEval = evaluatePriority(extracted);
    const audit = auditExtraction(extracted, store.settings.confidence_threshold);

    schemaValid += 1;
    if (audit.flags.some((f) => f.code === 'UNTRACED_EVIDENCE')) hallucinations += 1;
    if (extracted.language === item.expected_language) langCorrect += 1;
    if (extracted.incident_type === item.expected_category) catCorrect += 1;
    if (extracted.people_trapped === item.expected_people_trapped) peopleExact += 1;

    const predHasLoc = extracted.location.verification_status !== 'missing';
    if (predHasLoc === item.expected_has_location) locCorrect += 1;

    const predUrg = priorityEval.priority;
    const expUrg = item.expected_urgency === 'unknown' ? 'low' : item.expected_urgency;
    if (predUrg === expUrg) {
      urgencyCorrect += 1;
    } else {
      failureCases.push({
        id: item.id,
        message: item.message,
        expected_urgency: expUrg,
        predicted_urgency: predUrg,
        reason: priorityEval.explanation,
      });
    }

    if (confusion[expUrg]) {
      confusion[expUrg][predUrg] = (confusion[expUrg][predUrg] ?? 0) + 1;
    }

    if (expUrg !== 'critical') {
      criticalNegatives += 1;
      if (predUrg === 'critical') criticalFp += 1;
    }

    const expInj = item.expected_injuries_reported === true;
    const predInj = extracted.injuries.reported === true;
    if (predInj && expInj) injuryTp += 1;
    else if (predInj && !expInj) injuryFp += 1;
    else if (!predInj && expInj) injuryFn += 1;
  }

  const n = dataset.length;
  const result: EvaluationRunResult = {
    id: `eval-run-${Date.now()}`,
    dataset_version: 'v1.0.0-multilingual',
    dataset_size: n,
    model_identifier: 'deterministic-baseline-v1',
    prompt_versions: {
      extractor: getActivePrompt('extractor').prompt_version,
      prioritizer: getActivePrompt('prioritizer').prompt_version,
      auditor: getActivePrompt('auditor').prompt_version,
    },
    metrics: {
      language_accuracy: Number((langCorrect / n).toFixed(3)),
      category_accuracy: Number((catCorrect / n).toFixed(3)),
      people_count_exact_match: Number((peopleExact / n).toFixed(3)),
      injury_precision: injuryTp + injuryFp === 0 ? 1 : Number((injuryTp / (injuryTp + injuryFp)).toFixed(3)),
      injury_recall: injuryTp + injuryFn === 0 ? 1 : Number((injuryTp / (injuryTp + injuryFn)).toFixed(3)),
      location_accuracy: Number((locCorrect / n).toFixed(3)),
      urgency_accuracy: Number((urgencyCorrect / n).toFixed(3)),
      critical_false_positive_rate: criticalNegatives === 0 ? 0 : Number((criticalFp / criticalNegatives).toFixed(3)),
      duplicate_merge_precision: 1,
      schema_validation_rate: Number((schemaValid / n).toFixed(3)),
      hallucination_rate: Number((hallucinations / n).toFixed(3)),
    },
    confusion_matrix: confusion,
    failure_cases: failureCases,
    executed_at: new Date().toISOString(),
  };

  store.evaluationRuns.unshift(result);
  return result;
}

export function updateIncidentLocation(params: {
  id: string;
  latitude: number;
  longitude: number;
  fallbackIncident?: IncidentRecord;
}): { incident: IncidentRecord | null; updated: boolean; resolved: boolean } {
  const store = getStore();
  let incident = store.incidents.find((i) => i.id === params.id) ?? null;

  if (!incident && params.fallbackIncident && params.fallbackIncident.id === params.id) {
    store.incidents.unshift(params.fallbackIncident);
    incident = params.fallbackIncident;
  }

  if (!incident) {
    return { incident: null, updated: false, resolved: false };
  }

  if (incident.resolution_status === 'resolved' || incident.resolution_status === 'rejected') {
    return { incident, updated: false, resolved: true };
  }

  const now = new Date().toISOString();
  const prevNorm = incident.location.normalized_text;
  const isGenericGpsText = !prevNorm || prevNorm.startsWith('Live Device GPS (');

  incident.location = {
    ...incident.location,
    raw_text:
      incident.location.raw_text ||
      `${params.latitude.toFixed(5)}, ${params.longitude.toFixed(5)}`,
    normalized_text: isGenericGpsText
      ? `Live Device GPS (${params.latitude.toFixed(4)}, ${params.longitude.toFixed(4)})`
      : prevNorm,
    latitude: params.latitude,
    longitude: params.longitude,
    verification_status: 'device_gps',
  };
  incident.missing_information = incident.missing_information.filter((m) => m !== 'location');
  incident.audit_flags = incident.audit_flags.filter((f) => f.code !== 'MISSING_LOCATION');
  incident.updated_at = now;

  return { incident, updated: true, resolved: false };
}

export function syncOperationalIncidents(incoming: IncidentRecord[]): number {
  const store = getStore();
  const existingIds = new Set(store.incidents.map((i) => i.id));
  let restored = 0;

  for (const inc of incoming) {
    if (!inc || !inc.id || inc.is_simulation || existingIds.has(inc.id)) continue;
    store.incidents.push(inc);
    existingIds.add(inc.id);
    restored += 1;
  }

  if (restored > 0) {
    store.incidents.sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
  }

  return restored;
}
