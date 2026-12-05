import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getStore } from '@/lib/data/store';

const ResourceApprovalSchema = z.object({
  suggestion_id: z.string().min(1),
  approval_status: z.enum(['approved_suggestion', 'declined']),
  operator_label: z.string().min(1),
});

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const parsed = ResourceApprovalSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid resource approval payload' }, { status: 400 });
  }

  const store = getStore();
  const suggestion = store.resourceSuggestions.find((r) => r.id === parsed.data.suggestion_id);
  if (!suggestion) {
    return NextResponse.json({ error: 'Resource suggestion not found' }, { status: 404 });
  }

  const now = new Date().toISOString();
  suggestion.approval_status = parsed.data.approval_status;
  suggestion.reviewed_by = parsed.data.operator_label;
  suggestion.reviewed_at = now;

  store.auditLogs.unshift({
    id: `audit-${Date.now()}`,
    actor_label: parsed.data.operator_label,
    action: `RESOURCE_${parsed.data.approval_status.toUpperCase()}`,
    target_type: 'resource_suggestion',
    target_id: suggestion.id,
    details: `Operator marked ${suggestion.category} suggestion as ${parsed.data.approval_status} (suggestion only; no auto-dispatch).`,
    created_at: now,
  });

  return NextResponse.json({ suggestion });
}
