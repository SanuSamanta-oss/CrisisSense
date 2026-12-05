import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { checkRateLimit } from '@/lib/security/rate-limit';
import { createSession, findAccountByEmail, verifyPassword } from '@/lib/auth/auth-store';

const LoginSchema = z.object({
  email: z.string().trim().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  remember_me: z.boolean().default(true),
});

export async function POST(request: NextRequest) {
  const ip = request.headers.get('x-forwarded-for') || 'local';
  const rate = checkRateLimit(`auth:login:${ip}`, 5, 60_000);
  if (!rate.allowed) {
    const retryAfterSec = Math.max(1, Math.ceil((rate.resetAt - Date.now()) / 1000));
    return NextResponse.json(
      { error: `Rate limit reached (5 attempts/min). Retry in ${retryAfterSec}s.` },
      { status: 429, headers: { 'Retry-After': String(retryAfterSec) } }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = LoginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Invalid login credentials.' },
      { status: 400 }
    );
  }

  const account = await findAccountByEmail(parsed.data.email);
  if (!account || !account.password_hash || !verifyPassword(parsed.data.password, account.password_hash)) {
    return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
  }

  const { rawToken, expiresAt } = await createSession(account.id, parsed.data.remember_me);

  const response = NextResponse.json({
    user: {
      id: account.id,
      email: account.email,
      display_name: account.display_name,
      role_name: account.role_name,
    },
  });

  response.cookies.set('crisissense_session', rawToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    ...(parsed.data.remember_me ? { expires: expiresAt } : {}),
  });

  return response;
}
