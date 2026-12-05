import { NextRequest, NextResponse } from 'next/server';
import { getAccountBySessionToken } from '@/lib/auth/auth-store';

export async function GET(request: NextRequest) {
  const token = request.cookies.get('crisissense_session')?.value;
  if (!token) {
    return NextResponse.json({ authenticated: false, user: null });
  }

  const account = await getAccountBySessionToken(token);
  if (!account) {
    return NextResponse.json({ authenticated: false, user: null });
  }

  return NextResponse.json({
    authenticated: true,
    user: {
      id: account.id,
      email: account.email,
      phone: account.phone,
      display_name: account.display_name,
      role_name: account.role_name,
    },
  });
}
