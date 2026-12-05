import { NextRequest, NextResponse } from 'next/server';
import { syncOperationalIncidents } from '@/lib/data/store';
import type { IncidentRecord } from '@/types/crisis';

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const incidents =
    body && typeof body === 'object' && Array.isArray((body as { incidents?: unknown }).incidents)
      ? ((body as { incidents: IncidentRecord[] }).incidents)
      : [];

  const restored = syncOperationalIncidents(incidents);
  return NextResponse.json({ restored });
}
