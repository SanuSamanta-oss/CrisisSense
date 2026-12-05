import { NextRequest, NextResponse } from 'next/server';
import { getStore, resetSimulationData } from '@/lib/data/store';

export async function GET(request: NextRequest) {
  const store = getStore();
  const includeSimulation = request.nextUrl.searchParams.get('include_simulation') === 'true';
  const simulationOnly = request.nextUrl.searchParams.get('simulation_only') === 'true';

  const incidents = store.incidents.filter((inc) => {
    if (simulationOnly) return inc.is_simulation;
    if (!includeSimulation) return !inc.is_simulation;
    return true;
  });

  const incidentIds = new Set(incidents.map((i) => i.id));

  return NextResponse.json({
    incidents,
    events: store.events.filter((e) => incidentIds.has(e.incident_id)),
    verificationDiffs: store.verificationDiffs.filter((v) => incidentIds.has(v.incident_id)),
    duplicateCandidates: store.duplicateCandidates.filter((d) => incidentIds.has(d.source_incident_id)),
    resourceSuggestions: store.resourceSuggestions.filter((r) => incidentIds.has(r.incident_id)),
    resourceInventory: store.resourceInventory,
    auditLogs: store.auditLogs,
    evaluationRuns: store.evaluationRuns,
    settings: store.settings,
  });
}

export async function DELETE(request: NextRequest) {
  const scope = request.nextUrl.searchParams.get('scope');
  if (scope === 'simulation') {
    resetSimulationData();
    return NextResponse.json({ cleared: 'simulation' });
  }
  return NextResponse.json({ error: 'Unsupported delete scope' }, { status: 400 });
}
