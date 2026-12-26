import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import {
  checkRateLimit,
  createAdminToken,
  getAdminCookieConfig,
  getAdminSession,
  getClearAdminCookieConfig,
  hashPassword,
  verifyPassword,
} from '@/lib/auth';
import { sanitizeText } from '@/lib/dates';
import {
  getFullDatabase,
  mutateLocalDb,
} from '@/lib/db/store';


const ADMIN_USERNAME_DOMAIN = 'alamivillas.local';
// scrypt hash only (no plaintext stored). Change the password in Settings after first login.
const BUILTIN_ADMIN_HASH = process.env.ADMIN_BUILTIN_HASH || '4764692509330577688a547da29d0144:a9832542a5617db0273a9fc540a310970416d55aaab8ee59578d0ac395a2a9bc6b8f5104ecbe24a04a4796c5172d7578b94d715d106c5e5fb32a2456d3f8634f';

export async function GET() {
  const session = await getAdminSession();
  return NextResponse.json({
    authenticated: Boolean(session),
    user: session,
  });
}

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get('x-forwarded-for') || 'local';
    if (!checkRateLimit(`login:${ip}`, 15, 60_000)) {
      return NextResponse.json(
        { error: 'Too many login attempts. Please wait a minute.' },
        { status: 429 }
      );
    }

    const isHttps = req.headers.get('x-forwarded-proto') === 'https' || req.nextUrl.protocol === 'https:';
    const body = await req.json();
    const action = body.action || 'login';

    if (action === 'logout') {
      const res = NextResponse.json({ ok: true });
      res.cookies.set(getClearAdminCookieConfig());
      return res;
    }

    const rawId = sanitizeText(body.email, 160).toLowerCase();
    // Username login: "Admin" maps to the built-in owner account.
    const email = rawId.includes('@') ? rawId : `${rawId}@${ADMIN_USERNAME_DOMAIN}`;
    const password = typeof body.password === 'string' ? body.password : '';

    if (!rawId || password.length < 8) {
      return NextResponse.json(
        { error: 'Please enter your username and a password of at least 8 characters.' },
        { status: 400 }
      );
    }

    const db = await getFullDatabase();

    // Standard login
    let user = db.admin_users.find((u) => u.email.toLowerCase() === email && u.is_active);

    // First sign-in of the built-in owner "Admin" (or the owner set through ADMIN_DEFAULT_EMAIL / ADMIN_INITIAL_PASSWORD).
    // The account is then stored, and its password can be changed in Settings.
    const known = db.admin_users.some((u) => u.email.toLowerCase() === email);
    const envPassword = process.env.ADMIN_INITIAL_PASSWORD || '';
    const envOwner = envPassword.length >= 8 && email === (process.env.ADMIN_DEFAULT_EMAIL || '').toLowerCase() && password === envPassword;
    const builtin = email === `admin@${ADMIN_USERNAME_DOMAIN}` && verifyPassword(password, BUILTIN_ADMIN_HASH);
    if (!known && (builtin || envOwner)) {
      const now = new Date().toISOString();
      const record = { id: crypto.randomUUID(), email, full_name: builtin ? 'Admin' : 'Villa Owner', role: 'owner' as const, password_hash: builtin ? BUILTIN_ADMIN_HASH : hashPassword(password), is_active: true, last_login_at: null, created_at: now, updated_at: now };
      user = await mutateLocalDb(email, 'owner_account_created', 'admin_user', (local) => {
        const existing = local.admin_users.find((u) => u.email.toLowerCase() === email);
        if (!existing) local.admin_users.push(record);
        return existing || record;
      });
    }
    if (!user || !verifyPassword(password, user.password_hash)) {
      return NextResponse.json({ error: 'Invalid username or password.' }, { status: 401 });
    }

    const now = new Date().toISOString();
    await mutateLocalDb(email, 'admin_login', 'admin_user', (local) => {
      const target = local.admin_users.find((u) => u.id === user.id);
      if (target) target.last_login_at = now;
    });

    const token = await createAdminToken({
      sub: user.id,
      email: user.email,
      fullName: user.full_name,
      role: user.role,
    });
    const res = NextResponse.json({
      ok: true,
      user: { sub: user.id, email: user.email, fullName: user.full_name, role: user.role },
    });
    res.cookies.set(getAdminCookieConfig(token, isHttps));
    return res;
  } catch (err) {
    console.error('POST /api/admin/auth error:', err);
    return NextResponse.json({ error: 'Authentication error.' }, { status: 500 });
  }
}
