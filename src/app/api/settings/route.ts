import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getStore } from '@/lib/data/store';

const SettingsPatchSchema = z.object({
  ai_enabled: z.boolean().optional(),
  gemini_model: z.string().min(3).max(80).optional(),
  confidence_threshold: z.number().min(0.1).max(0.99).optional(),
  auto_flag_missing_location: z.boolean().optional(),
  duplicate_similarity_threshold: z.number().min(0.1).max(0.95).optional(),
  queue_refresh_seconds: z.number().int().min(5).max(120).optional(),
  compact_layout: z.boolean().optional(),
  reduced_motion: z.boolean().optional(),
  simulation_mode: z.boolean().optional(),
  pii_masking_enabled: z.boolean().optional(),
  data_retention_days: z.number().int().min(1).max(365).optional(),
  operator_name: z.string().min(2).max(80).optional(),
  operator_role: z.enum(['viewer', 'operator', 'supervisor', 'admin']).optional(),
});

export async function PATCH(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const parsed = SettingsPatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid settings update', details: parsed.error.flatten() }, { status: 400 });
  }

  const store = getStore();
  store.settings = { ...store.settings, ...parsed.data };
  store.auditLogs.unshift({
    id: `audit-${Date.now()}`,
    actor_label: store.settings.operator_name,
    action: 'SETTINGS_UPDATED',
    target_type: 'system_settings',
    target_id: 'global',
    details: `Updated settings keys: ${Object.keys(parsed.data).join(', ')}`,
    created_at: new Date().toISOString(),
  });

  return NextResponse.json({ settings: store.settings });
}
