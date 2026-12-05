import { NextRequest, NextResponse } from 'next/server';
import { revokeSessionToken } from '@/lib/auth/auth-store';

export async function POST(request: NextRequest) {
  const token = request.cookies.get('crisissense_session')?.value;
  if (token) {
    await revokeSessionToken(token);
  }
  const response = NextResponse.json({ ok: true });
  response.cookies.delete('crisissense_session');
  return response;
}
