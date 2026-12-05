import { NextRequest, NextResponse } from 'next/server';
import { getStore, updateIncidentLocation } from '@/lib/data/store';
import type { IncidentRecord } from '@/types/crisis';

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const store = getStore();
  const incident = store.incidents.find((i) => i.id === id);

  if (!incident) {
    return NextResponse.json({ error: 'Incident not found.' }, { status: 404 });
  }

  return NextResponse.json({ incident });
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  if (!body || typeof body !== 'object') {
    return NextResponse.json({ error: 'Invalid payload.' }, { status: 400 });
  }

  const payload = body as {
    latitude?: unknown;
    longitude?: unknown;
    fallbackIncident?: IncidentRecord;
  };

  if (
    typeof payload.latitude !== 'number' ||
    typeof payload.longitude !== 'number' ||
    !Number.isFinite(payload.latitude) ||
    !Number.isFinite(payload.longitude) ||
    payload.latitude < -90 ||
    payload.latitude > 90 ||
    payload.longitude < -180 ||
    payload.longitude > 180
  ) {
    return NextResponse.json({ error: 'Valid latitude and longitude are required.' }, { status: 400 });
  }

  const result = updateIncidentLocation({
    id,
    latitude: payload.latitude,
    longitude: payload.longitude,
    fallbackIncident: payload.fallbackIncident,
  });

  if (!result.incident) {
    return NextResponse.json({ error: 'Incident not found.' }, { status: 404 });
  }

  return NextResponse.json(result);
}
