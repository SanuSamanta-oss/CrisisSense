import { NextRequest, NextResponse } from 'next/server';
import { VerificationActionSchema } from '@/lib/schemas/extraction';
import { getStore } from '@/lib/data/store';

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const store = getStore();
  const incident = store.incidents.find((i) => i.id === id);

  if (!incident) {
    return NextResponse.json({ error: 'Incident not found.' }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const parsed = VerificationActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid verification payload', details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const now = new Date().toISOString();
  const previousSnapshot: Record<string, unknown> = {
    incident_type: incident.incident_type,
    priority: incident.priority,
    location: { ...incident.location },
    people_affected: incident.people_affected,
    people_trapped: incident.people_trapped,
    injuries: { ...incident.injuries },
    verification_status: incident.verification_status,
    resolution_status: incident.resolution_status,
  };

  if (data.action === 'confirm') {
    incident.verification_status = 'operator_verified';
    incident.needs_human_verification = false;
    incident.verified_by = data.operator_label;
    incident.verified_at = now;
    if (data.verify_location) {
      if (data.latitude !== undefined) incident.location.latitude = data.latitude;
      if (data.longitude !== undefined) incident.location.longitude = data.longitude;
      if (incident.location.latitude !== null && incident.location.longitude !== null) {
        incident.location.verification_status = 'operator_verified';
      }
    }
    incident.processing_status =
      incident.processing_status === 'ai_failed' ? 'manually_reviewed' : incident.processing_status;
    incident.updated_at = now;

    store.events.unshift({
      id: `evt-${Date.now()}`,
      incident_id: incident.id,
      event_type: 'human_verified',
      actor_type: 'operator',
      actor_label: data.operator_label,
      summary: `Confirmed by ${data.operator_label}${data.verify_location ? ' (location verified)' : ''}.`,
      created_at: now,
    });
  } else if (data.action === 'edit') {
    const u = data.updates;
    if (u.incident_type) incident.incident_type = u.incident_type;
    if (u.priority) incident.priority = u.priority;
    if (u.normalized_summary !== undefined) incident.normalized_summary = u.normalized_summary;
    if (u.location_raw_text !== undefined) incident.location.raw_text = u.location_raw_text;
    if (u.location_normalized_text !== undefined) incident.location.normalized_text = u.location_normalized_text;
    if (u.latitude !== undefined) incident.location.latitude = u.latitude;
    if (u.longitude !== undefined) incident.location.longitude = u.longitude;
    if (u.location_verification_status) {
      incident.location.verification_status = u.location_verification_status;
    }
    if (u.people_affected !== undefined) incident.people_affected = u.people_affected;
    if (u.people_trapped !== undefined) incident.people_trapped = u.people_trapped;
    if (u.injuries_reported !== undefined) incident.injuries.reported = u.injuries_reported;
    if (u.injury_severity) incident.injuries.severity = u.injury_severity;
    if (u.resolution_status) incident.resolution_status = u.resolution_status;

    incident.verification_status = 'edited_and_verified';
    incident.needs_human_verification = false;
    incident.verified_by = data.operator_label;
    incident.verified_at = now;
    incident.processing_status =
      incident.processing_status === 'ai_failed' ? 'manually_reviewed' : incident.processing_status;
    incident.updated_at = now;

    store.events.unshift({
      id: `evt-${Date.now()}`,
      incident_id: incident.id,
      event_type: 'incident_updated',
      actor_type: 'operator',
      actor_label: data.operator_label,
      summary: `Edited and verified by ${data.operator_label}.`,
      created_at: now,
    });
  } else if (data.action === 'reject') {
    incident.verification_status = 'rejected';
    incident.resolution_status = 'rejected';
    incident.rejection_reason = data.rejection_reason;
    incident.needs_human_verification = false;
    incident.verified_by = data.operator_label;
    incident.verified_at = now;
    incident.updated_at = now;

    store.events.unshift({
      id: `evt-${Date.now()}`,
      incident_id: incident.id,
      event_type: 'incident_rejected',
      actor_type: 'operator',
      actor_label: data.operator_label,
      summary: `Rejected by ${data.operator_label}: ${data.rejection_reason}`,
      created_at: now,
    });
  } else if (data.action === 'resolve') {
    incident.resolution_status = 'resolved';
    incident.resolved_at = now;
    incident.updated_at = now;

    store.events.unshift({
      id: `evt-${Date.now()}`,
      incident_id: incident.id,
      event_type: 'incident_resolved',
      actor_type: 'operator',
      actor_label: data.operator_label,
      summary: `Marked resolved by ${data.operator_label}.`,
      created_at: now,
    });
  }

  const updatedSnapshot: Record<string, unknown> = {
    incident_type: incident.incident_type,
    priority: incident.priority,
    location: { ...incident.location },
    people_affected: incident.people_affected,
    people_trapped: incident.people_trapped,
    injuries: { ...incident.injuries },
    verification_status: incident.verification_status,
    resolution_status: incident.resolution_status,
  };

  store.verificationDiffs.unshift({
    id: `diff-${Date.now()}`,
    incident_id: incident.id,
    operator_label: data.operator_label,
    action_type: data.action,
    previous_values: previousSnapshot,
    updated_values: updatedSnapshot,
    notes: data.notes || '',
    created_at: now,
  });

  store.auditLogs.unshift({
    id: `audit-${Date.now()}`,
    actor_label: data.operator_label,
    action: `INCIDENT_${data.action.toUpperCase()}`,
    target_type: 'incident',
    target_id: incident.incident_code,
    details: data.notes || `Operator executed ${data.action} on ${incident.incident_code}.`,
    created_at: now,
  });

  return NextResponse.json({ incident });
}
