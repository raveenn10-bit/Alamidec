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
  getSupabaseAdmin,
  isSupabaseConfigured,
  mutateLocalDb,
} from '@/lib/db/store';


const ADMIN_USERNAME_DOMAIN = 'alamivillas.local';
// scrypt hash only (no plaintext stored). Change the password in Settings after first login.
const BUILTIN_ADMIN_HASH = process.env.ADMIN_BUILTIN_HASH || '4764692509330577688a547da29d0144:a9832542a5617db0273a9fc540a310970416d55aaab8ee59578d0ac395a2a9bc6b8f5104ecbe24a04a4796c5172d7578b94d715d106c5e5fb32a2456d3f8634f';

export async function GET() {
  const session = await getAdminSession();
  const db = await getFullDatabase();
  const needsSetup = db.admin_users.length === 0;
  return NextResponse.json({
    authenticated: Boolean(session),
    needsSetup,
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
    const fullName = sanitizeText(body.full_name, 100) || 'Villa Owner';

    if (!rawId || password.length < 8) {
      return NextResponse.json(
        { error: 'Please enter your username and a password of at least 8 characters.' },
        { status: 400 }
      );
    }

    const db = await getFullDatabase();

    // First-run owner setup when no admin user exists yet
    if (action === 'setup') {
      if (db.admin_users.length > 0) {
        return NextResponse.json(
          { error: 'Admin account already initialized. Please sign in.' },
          { status: 409 }
        );
      }
      const now = new Date().toISOString();
      const newId = crypto.randomUUID();
      const passwordHash = hashPassword(password);

      if (isSupabaseConfigured()) {
        const sb = getSupabaseAdmin()!;
        await sb.from('admin_users').insert({
          id: newId,
          email,
          full_name: fullName,
          role: 'owner',
          password_hash: passwordHash,
          is_active: true,
          last_login_at: now,
        });
      } else {
        await mutateLocalDb(email, 'admin_initial_setup', 'admin_user', (local) => {
          local.admin_users.push({
            id: newId,
            email,
            full_name: fullName,
            role: 'owner',
            password_hash: passwordHash,
            is_active: true,
            last_login_at: now,
            created_at: now,
            updated_at: now,
          });
        });
      }

      const token = await createAdminToken({
        sub: newId,
        email,
        fullName,
        role: 'owner',
      });
      const res = NextResponse.json({
        ok: true,
        user: { sub: newId, email, fullName, role: 'owner' },
      });
      res.cookies.set(getAdminCookieConfig(token, isHttps));
      return res;
    }

    // Standard login
    let user = db.admin_users.find((u) => u.email.toLowerCase() === email && u.is_active);

    // Built-in owner account "Admin" (created on first successful login; password can be changed in Settings).
    if (!user && email === `admin@${ADMIN_USERNAME_DOMAIN}` && verifyPassword(password, BUILTIN_ADMIN_HASH)) {
      const now = new Date().toISOString();
      const record = { id: crypto.randomUUID(), email, full_name: 'Admin', role: 'owner' as const, password_hash: BUILTIN_ADMIN_HASH, is_active: true, last_login_at: null, created_at: now, updated_at: now };
      if (isSupabaseConfigured()) {
        const { data } = await getSupabaseAdmin()!.from('admin_users').insert({ email, full_name: 'Admin', role: 'owner', password_hash: BUILTIN_ADMIN_HASH, is_active: true }).select('*').single();
        user = data || record;
      } else {
        await mutateLocalDb(email, 'builtin_admin_created', 'admin_user', (local) => { local.admin_users.push(record); });
        user = record;
      }
    }
    if (!user || !verifyPassword(password, user.password_hash)) {
      return NextResponse.json({ error: 'Invalid username or password.' }, { status: 401 });
    }

    const now = new Date().toISOString();
    if (isSupabaseConfigured()) {
      const sb = getSupabaseAdmin()!;
      await sb.from('admin_users').update({ last_login_at: now }).eq('id', user.id);
    } else {
      await mutateLocalDb(email, 'admin_login', 'admin_user', (local) => {
        const target = local.admin_users.find((u) => u.id === user.id);
        if (target) target.last_login_at = now;
      });
    }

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
