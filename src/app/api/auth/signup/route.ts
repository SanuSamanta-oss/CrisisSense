import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { checkRateLimit } from '@/lib/security/rate-limit';
import { createAccount, createSession, findAccountByEmail } from '@/lib/auth/auth-store';

const SignupSchema = z.object({
  display_name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  email: z.string().trim().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters').max(128),
  remember_me: z.boolean().default(true),
});

export async function POST(request: NextRequest) {
  const ip = request.headers.get('x-forwarded-for') || 'local';
  const rate = checkRateLimit(`auth:signup:${ip}`, 5, 60_000);
  if (!rate.allowed) {
    const retryAfterSec = Math.max(1, Math.ceil((rate.resetAt - Date.now()) / 1000));
    return NextResponse.json(
      { error: `Too many signup attempts. Please retry in ${retryAfterSec}s.` },
      { status: 429, headers: { 'Retry-After': String(retryAfterSec) } }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = SignupSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Invalid signup input.' },
      { status: 400 }
    );
  }

  const existing = await findAccountByEmail(parsed.data.email);
  if (existing) {
    return NextResponse.json(
      { error: 'An account with this email already exists. Please sign in instead.' },
      { status: 409 }
    );
  }

  const account = await createAccount({
    email: parsed.data.email,
    password: parsed.data.password,
    display_name: parsed.data.display_name,
    provider: 'email',
  });

  const { rawToken, expiresAt } = await createSession(account.id, parsed.data.remember_me);

  const response = NextResponse.json(
    {
      user: {
        id: account.id,
        email: account.email,
        display_name: account.display_name,
        role_name: account.role_name,
      },
    },
    { status: 201 }
  );

  response.cookies.set('crisissense_session', rawToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    ...(parsed.data.remember_me ? { expires: expiresAt } : {}),
  });

  return response;
}
