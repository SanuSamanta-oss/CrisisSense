import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getStore } from '@/lib/data/store';

const MergeSchema = z.object({
  candidate_id: z.string().min(1),
  action: z.enum(['merge', 'dismiss', 'unmerge']),
  operator_label: z.string().min(1),
});

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const parsed = MergeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid duplicate action payload' }, { status: 400 });
  }

  const store = getStore();
  const candidate = store.duplicateCandidates.find((d) => d.id === parsed.data.candidate_id);
  if (!candidate) {
    return NextResponse.json({ error: 'Duplicate candidate not found' }, { status: 404 });
  }

  const now = new Date().toISOString();
  const source = store.incidents.find((i) => i.id === candidate.source_incident_id);
  const target = store.incidents.find((i) => i.id === candidate.candidate_incident_id);

  if (parsed.data.action === 'merge') {
    if (!candidate.location_evidence_sufficient) {
      return NextResponse.json(
        {
          error:
            'Safety rule violation: Cannot merge reports when either report lacks sufficient location evidence. Verify locations first.',
        },
        { status: 409 }
      );
    }
    candidate.status = 'merged';
    if (source && target) {
      if (!target.merged_report_ids.includes(source.report_id)) {
        target.merged_report_ids.push(source.report_id);
      }
      source.resolution_status = 'resolved';
      source.updated_at = now;
      store.events.unshift({
        id: `evt-${Date.now()}`,
        incident_id: target.id,
        event_type: 'incident_merged',
        actor_type: 'operator',
        actor_label: parsed.data.operator_label,
        summary: `Merged report ${source.report_id} into ${target.incident_code}.`,
        created_at: now,
      });
    }
  } else if (parsed.data.action === 'unmerge') {
    candidate.status = 'unmerged';
    if (source && target) {
      target.merged_report_ids = target.merged_report_ids.filter((r) => r !== source.report_id);
      source.resolution_status = 'open';
      source.updated_at = now;
      store.events.unshift({
        id: `evt-${Date.now()}`,
        incident_id: target.id,
        event_type: 'incident_unmerged',
        actor_type: 'operator',
        actor_label: parsed.data.operator_label,
        summary: `Unmerged report ${source.report_id} from ${target.incident_code}.`,
        created_at: now,
      });
    }
  } else {
    candidate.status = 'dismissed';
  }

  store.auditLogs.unshift({
    id: `audit-${Date.now()}`,
    actor_label: parsed.data.operator_label,
    action: `DUPLICATE_${parsed.data.action.toUpperCase()}`,
    target_type: 'duplicate_candidate',
    target_id: candidate.id,
    details: `Operator ${parsed.data.action}ed candidate (${candidate.source_incident_id} -> ${candidate.candidate_incident_id}).`,
    created_at: now,
  });

  return NextResponse.json({ candidate });
}
