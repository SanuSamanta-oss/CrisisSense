import { detectPromptInjection } from '@/lib/security/pii';
import type {
  AuditFlag,
  DuplicateCandidate,
  ExtractionResult,
  IncidentCategory,
  IncidentRecord,
  PriorityLevel,
  ResourceCategory,
  ResourceInventoryItem,
  ResourceSuggestion,
  SupportedLanguage,
} from '@/types/crisis';

// ============================================================================
// STAGE 2 — DETERMINISTIC PRIORITIZER
// ============================================================================

export interface PriorityEvaluation {
  priority: PriorityLevel;
  score: number;
  explanation: string;
  conflicts: string[];
}

const IMMEDIATE_DANGER_PATTERNS: RegExp[] = [
  /\b(trapped|drowning|collapsed|fire|burning|unconscious|bleeding|sos|urgent|emergency|help|save)\b/i,
  /\b(bachao|madad|aag|doob|fasa|phas|ghayal|mar\s*jayega|jaldi)\b/i,
  /\b(bachan|agun|dubche|atke|rokto|marattok|tara\s*tari|sahajyo)\b/i,
  /(बचाओ|मदद|आग|फंसे|डूब|घायल|तुरंत|अस्पताल)/,
  /(বাঁচান|সাহায্য|আগুন|আটকে|ডুবছে|রক্ত|গুরুতর|হাসপাতাল)/,
];

export function evaluatePriority(extraction: ExtractionResult): PriorityEvaluation {
  let score = 0;
  const reasons: string[] = [];
  const conflicts: string[] = [];

  if (extraction.suspicious) {
    return {
      priority: 'low',
      score: 10,
      explanation: 'Flagged as suspicious or potential prank/injection; routed for human review rather than escalating.',
      conflicts: ['Suspicious report flag active'],
    };
  }

  // Trapped people
  if (extraction.people_trapped !== null && extraction.people_trapped > 0) {
    const pts = extraction.people_trapped >= 5 ? 50 : 38;
    score += pts;
    reasons.push(`${extraction.people_trapped} people reported trapped (+${pts})`);
  }

  // Injuries
  if (extraction.injuries.reported === true) {
    if (extraction.injuries.severity === 'critical') {
      score += 35;
      reasons.push('Critical injuries reported (+35)');
    } else if (extraction.injuries.severity === 'serious') {
      score += 24;
      reasons.push('Serious injuries reported (+24)');
    } else if (extraction.injuries.severity === 'minor') {
      score += 10;
      reasons.push('Minor injuries reported (+10)');
    } else {
      score += 15;
      reasons.push('Injuries reported with unknown severity (+15)');
    }
  }

  // Category severity baseline
  const categoryWeights: Record<IncidentCategory, number> = {
    fire: 26,
    earthquake: 26,
    rescue: 24,
    medical: 22,
    flood: 20,
    cyclone: 20,
    infrastructure: 12,
    other: 6,
    unknown: 5,
  };
  const catPts = categoryWeights[extraction.incident_type] ?? 5;
  score += catPts;
  reasons.push(`Category "${extraction.incident_type}" baseline (+${catPts})`);

  // People affected
  if (extraction.people_affected !== null && extraction.people_affected > 0) {
    const affectedPts = extraction.people_affected >= 20 ? 15 : extraction.people_affected >= 5 ? 10 : 5;
    score += affectedPts;
    reasons.push(`${extraction.people_affected} people affected (+${affectedPts})`);
  }

  // Immediate danger lexical check on original message
  const dangerHits = IMMEDIATE_DANGER_PATTERNS.filter((rx) => rx.test(extraction.original_message)).length;
  if (dangerHits > 0) {
    const dangerPts = Math.min(18, dangerHits * 9);
    score += dangerPts;
    reasons.push(`Immediate danger indicators in original message (+${dangerPts})`);
  }

  // Model urgency advisory (capped — never determines urgency alone)
  if (extraction.urgency === 'critical') {
    score += 10;
    reasons.push('Model urgency signal: critical (+10 advisory)');
  } else if (extraction.urgency === 'high') {
    score += 6;
    reasons.push('Model urgency signal: high (+6 advisory)');
  }

  // Check for conflicts (do NOT downgrade missing location)
  if (extraction.location.verification_status === 'missing') {
    conflicts.push('Location missing — preserved urgency without automatic downgrade');
  }
  if (extraction.people_trapped !== null && extraction.people_affected !== null && extraction.people_trapped > extraction.people_affected) {
    conflicts.push('Reported people_trapped exceeds people_affected');
  }
  if (extraction.urgency === 'low' && (extraction.people_trapped ?? 0) > 0) {
    conflicts.push('Model urgency "low" conflicts with trapped people count');
  }

  const clampedScore = Math.min(100, Math.max(0, score));
  let priority: PriorityLevel = 'low';
  if (clampedScore >= 70) priority = 'critical';
  else if (clampedScore >= 45) priority = 'high';
  else if (clampedScore >= 25) priority = 'medium';

  return {
    priority,
    score: clampedScore,
    explanation: reasons.join('; ') + '.',
    conflicts,
  };
}

// ============================================================================
// STAGE 3 — DETERMINISTIC DEDUPLICATOR
// ============================================================================

function tokenize(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s]/gu, ' ')
      .split(/\s+/)
      .filter((t) => t.length > 2)
  );
}

function jaccardSimilarity(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let intersection = 0;
  for (const item of a) {
    if (b.has(item)) intersection++;
  }
  const union = a.size + b.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

export function findDuplicateCandidates(
  target: IncidentRecord,
  existing: IncidentRecord[],
  threshold = 0.32
): DuplicateCandidate[] {
  const candidates: DuplicateCandidate[] = [];
  const targetTokens = tokenize(`${target.normalized_summary} ${target.original_message}`);
  const targetLoc = (target.location.normalized_text || target.location.raw_text || '').trim().toLowerCase();
  const targetTime = new Date(target.created_at).getTime();

  for (const other of existing) {
    if (other.id === target.id || other.is_simulation !== target.is_simulation) continue;
    if (other.resolution_status === 'rejected') continue;

    const otherTime = new Date(other.created_at).getTime();
    const hoursApart = Math.abs(targetTime - otherTime) / (1000 * 60 * 60);
    if (hoursApart > 6) continue;

    const otherTokens = tokenize(`${other.normalized_summary} ${other.original_message}`);
    const textSim = jaccardSimilarity(targetTokens, otherTokens);
    const sameCategory = target.incident_type === other.incident_type && target.incident_type !== 'unknown';

    const otherLoc = (other.location.normalized_text || other.location.raw_text || '').trim().toLowerCase();
    const bothHaveLocation = targetLoc.length > 2 && otherLoc.length > 2;
    const locTokensA = tokenize(targetLoc);
    const locTokensB = tokenize(otherLoc);
    const locSim = bothHaveLocation ? jaccardSimilarity(locTokensA, locTokensB) : 0;

    const combinedScore = Number(
      Math.min(1, textSim * 0.55 + (sameCategory ? 0.2 : 0) + locSim * 0.25).toFixed(3)
    );

    if (combinedScore >= threshold) {
      // CRITICAL SAFETY RULE: Never auto-merge if either lacks sufficient location evidence
      const locationEvidenceSufficient = bothHaveLocation && locSim >= 0.35;
      candidates.push({
        id: `dup-${target.id.slice(0, 8)}-${other.id.slice(0, 8)}`,
        source_incident_id: target.id,
        candidate_incident_id: other.id,
        similarity_score: combinedScore,
        location_evidence_sufficient: locationEvidenceSufficient,
        rationale: locationEvidenceSufficient
          ? `Category match (${target.incident_type}), overlapping location evidence ("${targetLoc}" / "${otherLoc}"), and ${(combinedScore * 100).toFixed(0)}% similarity.`
          : `Potential duplicate (${(combinedScore * 100).toFixed(0)}% similarity) but location evidence is insufficient for automatic merge. Human review required.`,
        status: 'pending_review',
        created_at: new Date().toISOString(),
      });
    }
  }

  return candidates.sort((a, b) => b.similarity_score - a.similarity_score).slice(0, 5);
}

// ============================================================================
// STAGE 4 — DETERMINISTIC RESOURCE PLANNER (Suggestions Only)
// ============================================================================

export function suggestResources(
  incident: Pick<
    IncidentRecord,
    'id' | 'incident_type' | 'people_trapped' | 'people_affected' | 'injuries' | 'resources_needed' | 'suspicious'
  >,
  inventory: ResourceInventoryItem[]
): ResourceSuggestion[] {
  if (incident.suspicious) return [];

  const suggestions: Array<{ category: ResourceCategory; qty: number | null; rationale: string; data: string[] }> = [];
  const lookupAvailability = (cat: ResourceCategory) => {
    const matches = inventory.filter((i) => i.category === cat);
    if (matches.length === 0) return 'unknown' as const;
    const anyAvailable = matches.some((m) => m.availability_status === 'available' && (m.available_count ?? 0) > 0);
    if (anyAvailable) return 'available' as const;
    const allKnownUnavailable = matches.every((m) => m.availability_status === 'unavailable' || m.available_count === 0);
    return allKnownUnavailable ? ('unavailable' as const) : ('unknown' as const);
  };

  if (incident.incident_type === 'flood' || incident.incident_type === 'cyclone') {
    suggestions.push({
      category: 'boats',
      qty: incident.people_trapped ? Math.max(1, Math.ceil(incident.people_trapped / 6)) : null,
      rationale: `Water-access incident (${incident.incident_type}) may require inflatable or motorized rescue boats.`,
      data: [`incident_type=${incident.incident_type}`, `people_trapped=${incident.people_trapped ?? 'unknown'}`],
    });
  }

  if ((incident.people_trapped ?? 0) > 0 || incident.incident_type === 'rescue' || incident.incident_type === 'earthquake' || incident.incident_type === 'fire') {
    suggestions.push({
      category: 'rescue_teams',
      qty: incident.people_trapped ? Math.max(1, Math.ceil(incident.people_trapped / 5)) : 1,
      rationale: 'Extraction or structural/fire response team suggested for trapped or high-hazard reports.',
      data: [`incident_type=${incident.incident_type}`, `people_trapped=${incident.people_trapped ?? 'unknown'}`],
    });
  }

  if (incident.injuries.reported === true || incident.incident_type === 'medical') {
    suggestions.push({
      category: 'ambulances',
      qty: incident.injuries.severity === 'critical' ? 2 : 1,
      rationale: `Reported injuries (${incident.injuries.severity}) or medical incident warrant ambulance standby.`,
      data: [`injuries_reported=${incident.injuries.reported}`, `severity=${incident.injuries.severity}`],
    });
    suggestions.push({
      category: 'medical_supplies',
      qty: null,
      rationale: 'Trauma and first-aid kits recommended based on injury indicators.',
      data: incident.injuries.evidence.length > 0 ? incident.injuries.evidence : ['medical/injury indicator'],
    });
  }

  if ((incident.people_affected ?? 0) >= 5 || incident.incident_type === 'flood' || incident.incident_type === 'cyclone') {
    suggestions.push({
      category: 'food_and_water',
      qty: incident.people_affected ?? null,
      rationale: 'Potable water and emergency rations suggested for displaced or affected civilians.',
      data: [`people_affected=${incident.people_affected ?? 'unknown'}`],
    });
    suggestions.push({
      category: 'temporary_shelters',
      qty: null,
      rationale: 'Temporary shelter capacity check recommended for displaced groups.',
      data: [`incident_type=${incident.incident_type}`],
    });
  }

  if (incident.incident_type === 'infrastructure') {
    suggestions.push({
      category: 'communication_equipment',
      qty: 1,
      rationale: 'Utility or communications outage may require backup radio/satellite relays.',
      data: [`incident_type=${incident.incident_type}`],
    });
  }

  return suggestions.map((s, idx) => ({
    id: `res-${incident.id.slice(0, 8)}-${idx + 1}`,
    incident_id: incident.id,
    category: s.category,
    suggested_quantity: s.qty,
    rationale: s.rationale,
    supporting_data: s.data,
    availability_status: lookupAvailability(s.category),
    approval_status: 'pending_review',
    reviewed_by: null,
    reviewed_at: null,
  }));
}

// ============================================================================
// STAGE 5 — DETERMINISTIC AUDITOR
// ============================================================================

export interface AuditOutcome {
  passed: boolean;
  needsHumanVerification: boolean;
  flags: AuditFlag[];
}

export function auditExtraction(
  extraction: ExtractionResult,
  confidenceThreshold = 0.72
): AuditOutcome {
  const flags: AuditFlag[] = [];
  const injection = detectPromptInjection(extraction.original_message);

  if (injection.detected) {
    flags.push({
      code: 'PROMPT_INJECTION_DETECTED',
      severity: 'critical',
      message: 'Citizen message contains instruction-override patterns; flagged as untrusted.',
    });
  }

  if (extraction.suspicious) {
    flags.push({
      code: 'SUSPICIOUS_REPORT',
      severity: 'warning',
      message: 'Report marked suspicious; requires operator verification before any escalation.',
    });
  }

  if (extraction.location.verification_status === 'missing') {
    flags.push({
      code: 'MISSING_LOCATION',
      severity: 'warning',
      field: 'location',
      message: 'No verifiable location extracted from message.',
    });
  }

  if (extraction.confidence.overall < confidenceThreshold) {
    flags.push({
      code: 'LOW_CONFIDENCE',
      severity: 'warning',
      field: 'confidence',
      message: `Overall confidence (${(extraction.confidence.overall * 100).toFixed(0)}%) is below threshold (${(confidenceThreshold * 100).toFixed(0)}%).`,
    });
  }

  // Verify evidence spans trace back to original message (case-insensitive substring)
  const lowerOriginal = extraction.original_message.toLowerCase();
  const untracedEvidence = extraction.evidence.filter(
    (ev) => ev.trim().length > 0 && !lowerOriginal.includes(ev.trim().toLowerCase())
  );
  if (untracedEvidence.length > 0) {
    flags.push({
      code: 'UNTRACED_EVIDENCE',
      severity: 'warning',
      field: 'evidence',
      message: `${untracedEvidence.length} evidence span(s) do not match verbatim substrings in original message.`,
    });
  }

  // Check zero-vs-null integrity
  if (extraction.people_affected === 0 && !/\b(0|zero|no one|nobody|koi nahi|keu nei)\b/i.test(lowerOriginal)) {
    flags.push({
      code: 'SUSPECT_ZERO_COUNT',
      severity: 'info',
      field: 'people_affected',
      message: 'people_affected is 0 without explicit zero evidence; should be null if unknown.',
    });
  }

  const hasCritical = flags.some((f) => f.severity === 'critical');
  const needsHumanVerification =
    extraction.needs_human_verification ||
    flags.length > 0 ||
    extraction.confidence.overall < confidenceThreshold;

  return {
    passed: !hasCritical && untracedEvidence.length === 0,
    needsHumanVerification,
    flags,
  };
}

// ============================================================================
// SIMULATION / DETERMINISTIC PARSER (Used ONLY for Simulation Lab or Offline Test)
// ============================================================================

export function detectLanguageHeuristic(text: string): SupportedLanguage {
  const hasDevanagari = /[\u0900-\u097F]/.test(text);
  const hasBengali = /[\u0980-\u09FF]/.test(text);
  const hasLatin = /[a-zA-Z]/.test(text);

  if (hasDevanagari && hasLatin) return 'mixed';
  if (hasBengali && hasLatin) return 'mixed';
  if (hasDevanagari) return 'hindi';
  if (hasBengali) return 'bengali';

  const banglishHits = /\b(amra|ekhane|jol|agun|atke|ache|kothay|tara\s*tari|sahajyo|bari|ghor|bosti|nodir)\b/i.test(text);
  const hinglishHits = /\b(yahan|paani|aag|fasa|phasa|jaldi|bachao|madad|ghar|log|chhat|pul)\b/i.test(text);

  if (banglishHits && hinglishHits) return 'mixed';
  if (banglishHits) return 'romanized_bengali';
  if (hinglishHits) return 'romanized_hindi';
  if (hasLatin) return 'english';
  return 'unknown';
}

export function deterministicSimulationExtract(reportId: string, originalMessage: string): ExtractionResult {
  const lower = originalMessage.toLowerCase();
  const injection = detectPromptInjection(originalMessage);
  const language = detectLanguageHeuristic(originalMessage);

  let incidentType: IncidentCategory = 'unknown';
  if (/\b(flood|water|jol|paani|doob|submerged|boat|নদী|জল|ডুব)\b/i.test(originalMessage)) incidentType = 'flood';
  else if (/\b(fire|smoke|burning|agun|aag|आग|আগুন)\b/i.test(originalMessage)) incidentType = 'fire';
  else if (/\b(cyclone|storm|wind|jhor|toofan|ঝড়|तूफान)\b/i.test(originalMessage)) incidentType = 'cyclone';
  else if (/\b(earthquake|tremor|collapsed|building|bhookamp|ভূমিকম্প)\b/i.test(originalMessage)) incidentType = 'earthquake';
  else if (/\b(ambulance|bleeding|heart|unconscious|hospital|injury|injured|ghayal|rokto|রক্ত|घायल)\b/i.test(originalMessage)) incidentType = 'medical';
  else if (/\b(trapped|stuck|rescue|atke|fasa|phasa|आटके|ফঁসে|फंसे)\b/i.test(originalMessage)) incidentType = 'rescue';
  else if (/\b(power|transformer|bridge|road|tower|wire|electric)\b/i.test(originalMessage)) incidentType = 'infrastructure';

  const isPrank =
    injection.detected ||
    /\b(prank|just kidding|lol|haha|test ignore|free pizza)\b/i.test(lower);

  const trappedMatch = originalMessage.match(/(\d+)\s*(?:people|person|log|jon|family|children|kids)?\s*(?:trapped|stuck|atke|fasa|phasa)/i);
  const affectedMatch = originalMessage.match(/(\d+)\s*(?:people|person|log|jon|families|residents|affected)/i);

  const peopleTrapped = trappedMatch ? parseInt(trappedMatch[1], 10) : null;
  const peopleAffected = affectedMatch ? parseInt(affectedMatch[1], 10) : peopleTrapped;

  const hasInjury = /\b(injur|bleed|burn|fracture|unconscious|ghayal|rokto|আহত|घायल)\b/i.test(originalMessage);
  const criticalInjury = /\b(unconscious|severe bleeding|critical|not breathing|burns|rokto)\b/i.test(originalMessage);

  const knownLocations: Array<{ pattern: RegExp; normalized: string; lat: number; lng: number }> = [
    { pattern: /salt\s*lake\s*sector\s*5/i, normalized: 'Salt Lake Sector V, Kolkata', lat: 22.5735, lng: 88.4331 },
    { pattern: /howrah\s*station/i, normalized: 'Howrah Station Area, Howrah', lat: 22.5839, lng: 88.3426 },
    { pattern: /park\s*street/i, normalized: 'Park Street, Kolkata', lat: 22.5535, lng: 88.3527 },
    { pattern: /sundarban|gosaba/i, normalized: 'Gosaba Block, Sundarbans', lat: 22.1652, lng: 88.8079 },
    { pattern: /digha/i, normalized: 'Digha Coastal Zone, Purba Medinipur', lat: 21.6266, lng: 87.5074 },
    { pattern: /dharavi/i, normalized: 'Dharavi Sector, Mumbai', lat: 19.0422, lng: 72.8531 },
    { pattern: /rohini\s*sector\s*7/i, normalized: 'Rohini Sector 7, New Delhi', lat: 28.7145, lng: 77.1165 },
    { pattern: /guwahati|fancy\s*bazar/i, normalized: 'Fancy Bazar, Guwahati', lat: 26.1856, lng: 91.7412 },
  ];

  const matchedLoc = knownLocations.find((l) => l.pattern.test(originalMessage));
  const evidence: string[] = [];
  if (matchedLoc) {
    const m = originalMessage.match(matchedLoc.pattern);
    if (m?.[0]) evidence.push(m[0]);
  }
  if (trappedMatch?.[0]) evidence.push(trappedMatch[0]);

  const missingInfo: string[] = [];
  if (!matchedLoc) missingInfo.push('location');
  if (peopleTrapped === null) missingInfo.push('people_trapped');
  if (!hasInjury) missingInfo.push('injury_confirmation');

  return {
    report_id: reportId,
    original_message: originalMessage,
    language,
    incident_type: incidentType,
    location: {
      raw_text: matchedLoc ? (originalMessage.match(matchedLoc.pattern)?.[0] ?? matchedLoc.normalized) : null,
      normalized_text: matchedLoc ? matchedLoc.normalized : null,
      latitude: matchedLoc ? matchedLoc.lat : null,
      longitude: matchedLoc ? matchedLoc.lng : null,
      verification_status: matchedLoc ? 'extracted' : 'missing',
    },
    people_affected: peopleAffected,
    people_trapped: peopleTrapped,
    injuries: {
      reported: hasInjury ? true : null,
      severity: criticalInjury ? 'critical' : hasInjury ? 'serious' : 'unknown',
      evidence: hasInjury ? [originalMessage.match(/\b(injur\w*|bleed\w*|burn\w*|unconscious|ghayal|rokto)\b/i)?.[0] || 'injury mention'] : [],
    },
    resources_needed: incidentType === 'flood' ? ['boats', 'rescue_teams'] : incidentType === 'fire' ? ['rescue_teams', 'ambulances'] : [],
    urgency: isPrank ? 'low' : peopleTrapped || criticalInjury ? 'critical' : hasInjury ? 'high' : 'medium',
    confidence: {
      overall: isPrank ? 0.42 : matchedLoc ? 0.84 : 0.64,
      language: language === 'unknown' ? 0.3 : 0.88,
      location: matchedLoc ? 0.85 : 0.1,
      people_count: peopleTrapped !== null ? 0.82 : 0.3,
      injuries: hasInjury ? 0.78 : 0.35,
      urgency: 0.76,
    },
    reason: isPrank
      ? 'Synthetic/suspicious pattern detected; flagged for human review.'
      : `Simulation parser classified ${incidentType} report in ${language}.`,
    evidence,
    missing_information: missingInfo,
    suspicious: isPrank,
    needs_human_verification: true,
  };
}
