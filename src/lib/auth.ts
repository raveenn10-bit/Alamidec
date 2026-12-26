import crypto from 'crypto';
import { cookies } from 'next/headers';
import { SignJWT, jwtVerify } from 'jose';
import { readRecord, storageMode, updateRecord } from './db/backend';
import type { AdminRole } from './types';

const COOKIE_NAME = 'alami_admin_session';

let cachedSecret: Uint8Array | null = null;

/** ADMIN_SESSION_SECRET when set; otherwise a random secret generated once and kept in the database. */
async function getSessionSecret(): Promise<Uint8Array> {
  const envSecret = process.env.ADMIN_SESSION_SECRET;
  if (envSecret && envSecret.length >= 16) return new TextEncoder().encode(envSecret);
  if (cachedSecret) return cachedSecret;
  if (storageMode() !== 'ephemeral') {
    const fresh = () => ({ secret: crypto.randomBytes(48).toString('hex') });
    const stored = (await readRecord<{ secret: string }>('session_secret'))?.data
      ?? (await updateRecord<{ secret: string }, { secret: string }>('session_secret', fresh, (d) => d, (d) => ({ result: d })));
    cachedSecret = new TextEncoder().encode(stored.secret);
    return cachedSecret;
  }
  // No database and no secret: servers share nothing private, so derive a per-deployment value to avoid login loops.
  const derived = crypto
    .createHash('sha256')
    .update(`alami-session:${process.env.VERCEL_DEPLOYMENT_ID || process.env.VERCEL_URL}:${process.env.VERCEL_PROJECT_ID || ''}:${process.env.VERCEL_GIT_REPO_ID || ''}`)
    .digest('hex');
  return new TextEncoder().encode(derived);
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, key] = storedHash.split(':');
  if (!salt || !key) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(key, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

export interface AdminSessionPayload {
  sub: string;
  email: string;
  fullName: string;
  role: AdminRole;
}

export async function createAdminToken(payload: AdminSessionPayload): Promise<string> {
  return new SignJWT({
    email: payload.email,
    fullName: payload.fullName,
    role: payload.role,
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime('12h')
    .sign(await getSessionSecret());
}

export async function verifyAdminToken(token: string): Promise<AdminSessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, await getSessionSecret());
    if (!payload.sub || typeof payload.email !== 'string') return null;
    return {
      sub: payload.sub,
      email: payload.email,
      fullName: typeof payload.fullName === 'string' ? payload.fullName : 'Admin',
      role: (payload.role as AdminRole) || 'staff',
    };
  } catch {
    return null;
  }
}

export async function getAdminSession(): Promise<AdminSessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyAdminToken(token);
}

export function getAdminCookieConfig(token: string, isHttps = false) {
  return {
    name: COOKIE_NAME,
    value: token,
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: isHttps,
    path: '/',
    maxAge: 60 * 60 * 12,
  };
}

export function getClearAdminCookieConfig() {
  return {
    name: COOKIE_NAME,
    value: '',
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: false,
    path: '/',
    maxAge: 0,
  };
}

// Simple in-memory sliding-window rate limiter for API protection
const rateLimitStore = new Map<string, { count: number; resetAt: number }>();

export function checkRateLimit(key: string, maxRequests = 30, windowMs = 60_000): boolean {
  const now = Date.now();
  const entry = rateLimitStore.get(key);
  if (!entry || now > entry.resetAt) {
    rateLimitStore.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= maxRequests) {
    return false;
  }
  entry.count += 1;
  return true;
}
