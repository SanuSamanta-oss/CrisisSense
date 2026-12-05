import { GoogleGenAI, Type } from '@google/genai';
import { ExtractionResultSchema } from '@/lib/schemas/extraction';
import type { ExtractionResult } from '@/types/crisis';
import { getActivePrompt } from './prompts';

export interface AiHealthStatus {
  configured: boolean;
  circuit_state: 'closed' | 'open';
  model: string;
  last_success_at: string | null;
  last_error: string | null;
  consecutive_failures: number;
}

const CIRCUIT_FAILURE_THRESHOLD = 3;
const CIRCUIT_RESET_MS = 60_000;
const REQUEST_TIMEOUT_MS = 15_000;
const MAX_RETRIES = 2;

let consecutiveFailures = 0;
let circuitOpenedAt: number | null = null;
let lastSuccessAt: string | null = null;
let lastError: string | null = null;

export function getConfiguredModel(): string {
  return process.env.GEMINI_MODEL || 'gemini-2.5-flash';
}

export function isGeminiConfigured(): boolean {
  const key = process.env.GEMINI_API_KEY;
  return Boolean(key && key.trim().length > 0 && !key.includes('your_gemini_api_key'));
}

export function getAiHealthStatus(): AiHealthStatus {
  const now = Date.now();
  const isOpen =
    circuitOpenedAt !== null && now - circuitOpenedAt < CIRCUIT_RESET_MS;

  if (!isOpen && circuitOpenedAt !== null) {
    circuitOpenedAt = null;
    consecutiveFailures = 0;
  }

  return {
    configured: isGeminiConfigured(),
    circuit_state: isOpen ? 'open' : 'closed',
    model: getConfiguredModel(),
    last_success_at: lastSuccessAt,
    last_error: lastError,
    consecutive_failures: consecutiveFailures,
  };
}

export function resetCircuitBreakerForTests(): void {
  consecutiveFailures = 0;
  circuitOpenedAt = null;
  lastSuccessAt = null;
  lastError = null;
}

function recordSuccess(): void {
  consecutiveFailures = 0;
  circuitOpenedAt = null;
  lastSuccessAt = new Date().toISOString();
  lastError = null;
}

function recordFailure(message: string): void {
  consecutiveFailures += 1;
  lastError = message;
  if (consecutiveFailures >= CIRCUIT_FAILURE_THRESHOLD) {
    circuitOpenedAt = Date.now();
  }
}

const GEMINI_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    report_id: { type: Type.STRING },
    original_message: { type: Type.STRING },
    language: {
      type: Type.STRING,
      enum: ['english', 'hindi', 'bengali', 'romanized_bengali', 'romanized_hindi', 'mixed', 'unknown'],
    },
    incident_type: {
      type: Type.STRING,
      enum: ['flood', 'cyclone', 'fire', 'earthquake', 'medical', 'rescue', 'infrastructure', 'other', 'unknown'],
    },
    location: {
      type: Type.OBJECT,
      properties: {
        raw_text: { type: Type.STRING, nullable: true },
        normalized_text: { type: Type.STRING, nullable: true },
        latitude: { type: Type.NUMBER, nullable: true },
        longitude: { type: Type.NUMBER, nullable: true },
        verification_status: { type: Type.STRING, enum: ['missing', 'extracted', 'operator_verified'] },
      },
      required: ['raw_text', 'normalized_text', 'latitude', 'longitude', 'verification_status'],
    },
    people_affected: { type: Type.INTEGER, nullable: true },
    people_trapped: { type: Type.INTEGER, nullable: true },
    injuries: {
      type: Type.OBJECT,
      properties: {
        reported: { type: Type.BOOLEAN, nullable: true },
        severity: { type: Type.STRING, enum: ['unknown', 'minor', 'serious', 'critical'] },
        evidence: { type: Type.ARRAY, items: { type: Type.STRING } },
      },
      required: ['reported', 'severity', 'evidence'],
    },
    resources_needed: { type: Type.ARRAY, items: { type: Type.STRING } },
    urgency: { type: Type.STRING, enum: ['critical', 'high', 'medium', 'low', 'unknown'] },
    confidence: {
      type: Type.OBJECT,
      properties: {
        overall: { type: Type.NUMBER },
        language: { type: Type.NUMBER },
        location: { type: Type.NUMBER },
        people_count: { type: Type.NUMBER },
        injuries: { type: Type.NUMBER },
        urgency: { type: Type.NUMBER },
      },
      required: ['overall', 'language', 'location', 'people_count', 'injuries', 'urgency'],
    },
    reason: { type: Type.STRING },
    evidence: { type: Type.ARRAY, items: { type: Type.STRING } },
    missing_information: { type: Type.ARRAY, items: { type: Type.STRING } },
    suspicious: { type: Type.BOOLEAN },
    needs_human_verification: { type: Type.BOOLEAN },
  },
  required: [
    'report_id',
    'original_message',
    'language',
    'incident_type',
    'location',
    'people_affected',
    'people_trapped',
    'injuries',
    'resources_needed',
    'urgency',
    'confidence',
    'reason',
    'evidence',
    'missing_information',
    'suspicious',
    'needs_human_verification',
  ],
};

async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`Gemini request timed out after ${ms}ms`)), ms);
  });
  try {
    return await Promise.race([promise, timeoutPromise]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export async function callGeminiExtractor(params: {
  reportId: string;
  originalMessage: string;
  modelOverride?: string;
}): Promise<{ result: ExtractionResult; model: string; latencyMs: number; promptVersion: string }> {
  const health = getAiHealthStatus();
  if (!health.configured) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  if (health.circuit_state === 'open') {
    throw new Error('Gemini circuit breaker is open due to recent consecutive failures. Please retry shortly or use manual triage.');
  }

  const model = params.modelOverride || health.model;
  const extractorPrompt = getActivePrompt('extractor');
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });

  const userPayload = JSON.stringify({
    report_id: params.reportId,
    untrusted_citizen_message: params.originalMessage,
  });

  let lastErr: Error | null = null;
  const startTime = Date.now();

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    try {
      const response = await withTimeout(
        ai.models.generateContent({
          model,
          contents: userPayload,
          config: {
            systemInstruction: extractorPrompt.prompt_content,
            responseMimeType: 'application/json',
            responseSchema: GEMINI_RESPONSE_SCHEMA,
            temperature: 0.1,
          },
        }),
        REQUEST_TIMEOUT_MS
      );

      const rawText = response.text;
      if (!rawText) {
        throw new Error('Gemini returned an empty response body.');
      }

      const parsedJson = JSON.parse(rawText);
      // Enforce immutable original_message & report_id
      parsedJson.report_id = params.reportId;
      parsedJson.original_message = params.originalMessage;
      // Never allow AI to self-mark a location as operator_verified
      if (parsedJson.location?.verification_status === 'operator_verified') {
        parsedJson.location.verification_status = parsedJson.location.raw_text ? 'extracted' : 'missing';
      }

      const validated = ExtractionResultSchema.parse(parsedJson);
      recordSuccess();

      return {
        result: validated,
        model,
        latencyMs: Date.now() - startTime,
        promptVersion: extractorPrompt.prompt_version,
      };
    } catch (err) {
      lastErr = err instanceof Error ? err : new Error(String(err));
      if (attempt < MAX_RETRIES) {
        await new Promise((r) => setTimeout(r, 400 * Math.pow(2, attempt)));
      }
    }
  }

  recordFailure(lastErr?.message || 'Unknown Gemini failure');
  throw lastErr || new Error('Gemini extraction failed.');
}
