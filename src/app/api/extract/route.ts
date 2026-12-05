import { NextRequest, NextResponse } from 'next/server';
import { IngestBulkReportSchema, IngestSingleReportSchema } from '@/lib/schemas/extraction';
import { checkRateLimit } from '@/lib/security/rate-limit';
import { ingestMessage } from '@/lib/data/store';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function POST(request: NextRequest) {
  const ip = request.headers.get('x-forwarded-for') || 'local';
  const rate = checkRateLimit(`extract:${ip}`);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'Rate limit exceeded. Please wait before submitting more reports.' },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  // Check bulk vs single
  if (body && typeof body === 'object' && 'messages' in body) {
    const parsed = IngestBulkReportSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const results = [];
    for (const item of parsed.data.messages) {
      const res = await ingestMessage({
        message: item.message,
        source_channel: item.source_channel,
        is_simulation: parsed.data.is_simulation,
        simulation_session_id: parsed.data.simulation_session_id,
      });
      results.push(res);
    }

    return NextResponse.json({ count: results.length, results }, { status: 201, headers: CORS_HEADERS });
  }

  const parsed = IngestSingleReportSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Validation failed', details: parsed.error.flatten() },
      { status: 400, headers: CORS_HEADERS }
    );
  }

  const result = await ingestMessage({
    message: parsed.data.message,
    source_channel: parsed.data.source_channel,
    device_latitude: parsed.data.device_latitude,
    device_longitude: parsed.data.device_longitude,
    is_simulation: parsed.data.is_simulation,
    simulation_session_id: parsed.data.simulation_session_id,
    manual_priority: parsed.data.manual_priority,
    manual_category: parsed.data.manual_category,
  });

  return NextResponse.json(result, { status: 201, headers: CORS_HEADERS });
}
