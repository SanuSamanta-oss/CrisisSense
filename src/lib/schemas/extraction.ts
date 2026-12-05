import { z } from 'zod';

export const SupportedLanguageSchema = z.enum([
  'english',
  'hindi',
  'bengali',
  'romanized_bengali',
  'romanized_hindi',
  'mixed',
  'unknown',
]);

export const IncidentCategorySchema = z.enum([
  'flood',
  'cyclone',
  'fire',
  'earthquake',
  'medical',
  'rescue',
  'infrastructure',
  'other',
  'unknown',
]);

export const UrgencyLevelSchema = z.enum(['critical', 'high', 'medium', 'low', 'unknown']);
export const PriorityLevelSchema = z.enum(['critical', 'high', 'medium', 'low']);
export const InjurySeveritySchema = z.enum(['unknown', 'minor', 'serious', 'critical']);
export const LocationVerificationStatusSchema = z.enum([
  'missing',
  'extracted',
  'device_gps',
  'operator_verified',
]);

export const ExtractionLocationSchema = z.object({
  raw_text: z.string().nullable(),
  normalized_text: z.string().nullable(),
  latitude: z.number().min(-90).max(90).nullable(),
  longitude: z.number().min(-180).max(180).nullable(),
  verification_status: LocationVerificationStatusSchema,
});

export const ExtractionInjuriesSchema = z.object({
  reported: z.boolean().nullable(),
  severity: InjurySeveritySchema,
  evidence: z.array(z.string()),
});

export const ExtractionConfidenceSchema = z.object({
  overall: z.number().min(0).max(1),
  language: z.number().min(0).max(1),
  location: z.number().min(0).max(1),
  people_count: z.number().min(0).max(1),
  injuries: z.number().min(0).max(1),
  urgency: z.number().min(0).max(1),
});

export const ExtractionResultSchema = z.object({
  report_id: z.string().min(1),
  original_message: z.string().min(1),
  language: SupportedLanguageSchema,
  incident_type: IncidentCategorySchema,
  location: ExtractionLocationSchema,
  people_affected: z.number().int().min(0).nullable(),
  people_trapped: z.number().int().min(0).nullable(),
  injuries: ExtractionInjuriesSchema,
  resources_needed: z.array(z.string()),
  urgency: UrgencyLevelSchema,
  confidence: ExtractionConfidenceSchema,
  reason: z.string(),
  evidence: z.array(z.string()),
  missing_information: z.array(z.string()),
  suspicious: z.boolean(),
  needs_human_verification: z.boolean(),
});

export const IngestSingleReportSchema = z.object({
  message: z.string().trim().min(3, 'Message must be at least 3 characters').max(4000, 'Message exceeds 4000 character limit'),
  source_channel: z
    .enum(['web_intake', 'citizen_sms', 'voice_transcript', 'bulk_import', 'simulation', 'manual_entry'])
    .default('web_intake'),
  device_latitude: z.number().min(-90).max(90).nullable().optional(),
  device_longitude: z.number().min(-180).max(180).nullable().optional(),
  is_simulation: z.boolean().default(false),
  simulation_session_id: z.string().nullable().optional(),
  manual_priority: PriorityLevelSchema.optional(),
  manual_category: IncidentCategorySchema.optional(),
});

export const IngestBulkReportSchema = z.object({
  messages: z
    .array(
      z.object({
        message: z.string().trim().min(3).max(4000),
        source_channel: z
          .enum(['web_intake', 'citizen_sms', 'voice_transcript', 'bulk_import', 'simulation', 'manual_entry'])
          .default('bulk_import'),
      })
    )
    .min(1)
    .max(50, 'Bulk ingestion is limited to 50 messages per request'),
  is_simulation: z.boolean().default(false),
  simulation_session_id: z.string().nullable().optional(),
});

export const VerificationActionSchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('confirm'),
    operator_label: z.string().trim().min(1).max(120),
    notes: z.string().max(1000).default(''),
    verify_location: z.boolean().default(false),
    latitude: z.number().min(-90).max(90).nullable().optional(),
    longitude: z.number().min(-180).max(180).nullable().optional(),
  }),
  z.object({
    action: z.literal('edit'),
    operator_label: z.string().trim().min(1).max(120),
    notes: z.string().max(1000).default(''),
    updates: z.object({
      incident_type: IncidentCategorySchema.optional(),
      priority: PriorityLevelSchema.optional(),
      normalized_summary: z.string().max(1000).optional(),
      location_raw_text: z.string().max(300).nullable().optional(),
      location_normalized_text: z.string().max(300).nullable().optional(),
      latitude: z.number().min(-90).max(90).nullable().optional(),
      longitude: z.number().min(-180).max(180).nullable().optional(),
      location_verification_status: LocationVerificationStatusSchema.optional(),
      people_affected: z.number().int().min(0).nullable().optional(),
      people_trapped: z.number().int().min(0).nullable().optional(),
      injuries_reported: z.boolean().nullable().optional(),
      injury_severity: InjurySeveritySchema.optional(),
      resolution_status: z.enum(['open', 'in_review', 'resolved', 'rejected']).optional(),
    }),
  }),
  z.object({
    action: z.literal('reject'),
    operator_label: z.string().trim().min(1).max(120),
    rejection_reason: z.string().trim().min(3, 'Rejection reason is required').max(500),
    notes: z.string().max(1000).default(''),
  }),
  z.object({
    action: z.literal('resolve'),
    operator_label: z.string().trim().min(1).max(120),
    notes: z.string().max(1000).default(''),
  }),
]);
