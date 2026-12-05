import crypto from 'node:crypto';
import { createClient } from '@supabase/supabase-js';

export interface AuthAccount {
  id: string;
  email: string | null;
  phone: string | null;
  password_hash: string | null;
  display_name: string;
  provider: 'email' | 'phone' | 'google';
  role_name: 'viewer' | 'operator' | 'supervisor' | 'admin';
  last_login_at: string | null;
  created_at: string;
}

export interface AuthSession {
  token_hash: string;
  account_id: string;
  remember_me: boolean;
  expires_at: string;
}

interface AuthMemStore {
  accounts: AuthAccount[];
  sessions: AuthSession[];
}

const globalForAuth = globalThis as unknown as { __crisissenseAuthStore?: AuthMemStore };

function getAuthMemStore(): AuthMemStore {
  if (!globalForAuth.__crisissenseAuthStore) {
    globalForAuth.__crisissenseAuthStore = { accounts: [], sessions: [] };
  }
  return globalForAuth.__crisissenseAuthStore;
}

function getSupabaseAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey || url.includes('your-project-id') || serviceKey.includes('your_supabase')) {
    return null;
  }
  return createClient(url, serviceKey, { auth: { persistSession: false } });
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, keyHex] = storedHash.split(':');
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

export function generateSessionToken(): { rawToken: string; tokenHash: string } {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
  return { rawToken, tokenHash };
}

export function hashToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

export async function findAccountByEmail(email: string): Promise<AuthAccount | null> {
  const normalized = email.trim().toLowerCase();
  const sb = getSupabaseAdmin();
  if (sb) {
    try {
      const { data, error } = await sb
        .from('auth_accounts')
        .select('*')
        .eq('email', normalized)
        .maybeSingle();
      if (!error && data) return data as AuthAccount;
    } catch {
      // Fallback to memory store if migration 002 hasn't been applied yet
    }
  }
  return getAuthMemStore().accounts.find((a) => a.email === normalized) || null;
}

export async function createAccount(params: {
  email?: string | null;
  phone?: string | null;
  password?: string;
  display_name: string;
  provider: 'email' | 'phone' | 'google';
}): Promise<AuthAccount> {
  const now = new Date().toISOString();
  const account: AuthAccount = {
    id: crypto.randomUUID(),
    email: params.email ? params.email.trim().toLowerCase() : null,
    phone: params.phone ? params.phone.trim() : null,
    password_hash: params.password ? hashPassword(params.password) : null,
    display_name: params.display_name.trim(),
    provider: params.provider,
    role_name: 'operator',
    last_login_at: now,
    created_at: now,
  };

  const sb = getSupabaseAdmin();
  if (sb) {
    try {
      const { data, error } = await sb.from('auth_accounts').insert(account).select('*').single();
      if (!error && data) return data as AuthAccount;
    } catch {
      // Fallback to memory store
    }
  }

  getAuthMemStore().accounts.push(account);
  return account;
}

export async function createSession(accountId: string, rememberMe: boolean): Promise<{ rawToken: string; expiresAt: Date }> {
  const { rawToken, tokenHash } = generateSessionToken();
  const ttlMs = rememberMe ? 30 * 24 * 60 * 60 * 1000 : 12 * 60 * 60 * 1000;
  const expiresAt = new Date(Date.now() + ttlMs);
  const session: AuthSession = {
    token_hash: tokenHash,
    account_id: accountId,
    remember_me: rememberMe,
    expires_at: expiresAt.toISOString(),
  };

  const sb = getSupabaseAdmin();
  if (sb) {
    try {
      await sb.from('auth_sessions').insert(session);
      await sb.from('auth_accounts').update({ last_login_at: new Date().toISOString() }).eq('id', accountId);
    } catch {
      // Fallback to memory store
    }
  }

  getAuthMemStore().sessions.push(session);
  return { rawToken, expiresAt };
}

export async function getAccountBySessionToken(rawToken: string): Promise<AuthAccount | null> {
  const tokenHash = hashToken(rawToken);
  const nowIso = new Date().toISOString();

  const sb = getSupabaseAdmin();
  if (sb) {
    try {
      const { data: sessionRow } = await sb
        .from('auth_sessions')
        .select('account_id, expires_at')
        .eq('token_hash', tokenHash)
        .gt('expires_at', nowIso)
        .maybeSingle();

      if (sessionRow?.account_id) {
        const { data: acct } = await sb
          .from('auth_accounts')
          .select('*')
          .eq('id', sessionRow.account_id)
          .maybeSingle();
        if (acct) return acct as AuthAccount;
      }
    } catch {
      // Fallback to memory store
    }
  }

  const mem = getAuthMemStore();
  const memSess = mem.sessions.find((s) => s.token_hash === tokenHash && s.expires_at > nowIso);
  if (!memSess) return null;
  return mem.accounts.find((a) => a.id === memSess.account_id) || null;
}

export async function revokeSessionToken(rawToken: string): Promise<void> {
  const tokenHash = hashToken(rawToken);
  const sb = getSupabaseAdmin();
  if (sb) {
    try {
      await sb.from('auth_sessions').delete().eq('token_hash', tokenHash);
    } catch {
      // Ignore
    }
  }
  const mem = getAuthMemStore();
  mem.sessions = mem.sessions.filter((s) => s.token_hash !== tokenHash);
}
