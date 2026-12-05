import { NextResponse } from 'next/server';
import { getAiHealthStatus } from '@/lib/ai/gemini-client';
import { isSupabaseConfigured } from '@/lib/supabase/client';
import { getStore } from '@/lib/data/store';

export async function GET() {
  const ai = getAiHealthStatus();
  const supabaseConfigured = isSupabaseConfigured();
  const store = getStore();

  return NextResponse.json({
    status: 'ok',
    mode: process.env.NEXT_PUBLIC_APP_MODE || 'prototype',
    ai: {
      configured: ai.configured,
      enabled: store.settings.ai_enabled,
      circuit_state: ai.circuit_state,
      model: store.settings.gemini_model,
      last_success_at: ai.last_success_at,
      last_error: ai.last_error,
    },
    database: {
      provider: supabaseConfigured ? 'supabase' : 'in_memory_prototype',
      configured: supabaseConfigured,
    },
    timestamp: new Date().toISOString(),
  });
}
