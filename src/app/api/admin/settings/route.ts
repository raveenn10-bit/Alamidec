import { revalidatePath } from 'next/cache';
import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { getAdminSession, hashPassword } from '@/lib/auth';
import { sanitizeText } from '@/lib/dates';
import { isCalendarUrl, syncCalendars } from '@/lib/ical';
import {
  getFullDatabase,
  MAX_VILLA_GUESTS,
  mutateLocalDb,
} from '@/lib/db/store';
import type { AdminRole } from '@/lib/types';

export async function GET() {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  if (session.role === 'staff') return NextResponse.json({ error: 'Your role cannot download the backup. Ask the owner or a manager.' }, { status: 403 });
  const db = await getFullDatabase();
  const safeDb = {
    ...db,
    admin_users: db.admin_users.map(({ password_hash: _ph, ...u }) => u),
  };
  return new NextResponse(JSON.stringify(safeDb, null, 2), {
    status: 200,
    headers: {
      'Content-Type': 'application/json',
      'Content-Disposition': `attachment; filename="alami-villas-backup-${new Date()
        .toISOString()
        .slice(0, 10)}.json"`,
    },
  });
}

export async function PATCH(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const body = await req.json();
    const now = new Date().toISOString();

    if (body.action === 'change_password') {
      const newPassword = typeof body.new_password === 'string' ? body.new_password : '';
      if (newPassword.length < 8) {
        return NextResponse.json(
          { error: 'Password must be at least 8 characters.' },
          { status: 400 }
        );
      }
      const passwordHash = hashPassword(newPassword);
      const changed = await mutateLocalDb(session.email, 'password_changed', 'admin_user', (db) => {
        const u = db.admin_users.find((a) => a.id === session.sub);
        if (u) {
          u.password_hash = passwordHash;
          u.updated_at = now;
        }
        return Boolean(u);
      });
      if (!changed) return NextResponse.json({ error: 'Your account was not found. Sign out, sign in again and retry.' }, { status: 404 });
      return NextResponse.json({ ok: true });
    }

    if (body.action === 'add_staff') {
      if (session.role !== 'owner') {
        return NextResponse.json({ error: 'Only owners can add staff accounts.' }, { status: 403 });
      }
      const email = sanitizeText(body.email, 160).toLowerCase();
      const fullName = sanitizeText(body.full_name, 100);
      const role: AdminRole = ['owner', 'manager', 'staff', 'developer'].includes(body.role)
        ? body.role
        : 'staff';
      const password = typeof body.password === 'string' ? body.password : '';
      if (!email || !email.includes('@') || !fullName || password.length < 8) {
        return NextResponse.json(
          { error: 'Valid name, email, and 8+ character password required.' },
          { status: 400 }
        );
      }
      const passwordHash = hashPassword(password);
      const added = await mutateLocalDb(session.email, 'staff_added', 'admin_user', (db) => {
        if (db.admin_users.some((u) => u.email.toLowerCase() === email)) return false;
        db.admin_users.push({
          id: crypto.randomUUID(),
          email,
          full_name: fullName,
          role,
          password_hash: passwordHash,
          is_active: true,
          last_login_at: null,
          created_at: now,
          updated_at: now,
        });
        return true;
      });
      if (!added) return NextResponse.json({ error: 'An account with this email already exists.' }, { status: 409 });
      return NextResponse.json({ ok: true }, { status: 201 });
    }

    if (body.action === 'update_guest' && body.guest_id) {
      const notes = sanitizeText(body.notes, 1000);
      await mutateLocalDb(session.email, 'guest_notes_updated', 'guest', (db) => {
        const g = db.guests.find((x) => x.id === body.guest_id);
        if (g) {
          g.notes = notes;
          g.updated_at = now;
        }
      });
      return NextResponse.json({ ok: true });
    }

    if (body.settings) {
      if (session.role === 'staff') return NextResponse.json({ error: 'Your role cannot change this. Ask the owner or a manager.' }, { status: 403 });
      const s = body.settings;
      for (const link of [s.airbnb_ical_url, s.bookingcom_ical_url]) {
        if (link && !isCalendarUrl(String(link).trim())) return NextResponse.json({ error: 'Calendar links must start with https://' }, { status: 400 });
      }
      const updates = {
        brand_name: sanitizeText(s.brand_name, 100) || 'ALAMI Villas',
        address: sanitizeText(s.address, 240),
        max_guests: Math.max(1, Math.min(MAX_VILLA_GUESTS, Math.round(Number(s.max_guests)) || MAX_VILLA_GUESTS)),
        checkin_time: sanitizeText(s.checkin_time, 10) || '14:00',
        checkout_time: sanitizeText(s.checkout_time, 10) || '11:00',
        google_maps_url: sanitizeText(s.google_maps_url, 400),
        instagram_url: sanitizeText(s.instagram_url, 400),
        whatsapp_number: sanitizeText(s.whatsapp_number, 25).replace(/[^\d]/g, ''),
        contact_email: sanitizeText(s.contact_email, 160),
        contact_phone: sanitizeText(s.contact_phone, 40),
        airbnb_ical_url: sanitizeText(s.airbnb_ical_url, 500),
        bookingcom_ical_url: sanitizeText(s.bookingcom_ical_url, 500),
        notify_admin_email: Boolean(s.notify_admin_email),
        notify_guest_email: Boolean(s.notify_guest_email),
        updated_at: now,
      };
      const settings = await mutateLocalDb(session.email, 'settings_updated', 'property_settings', (db) => {
        db.property_settings = { ...db.property_settings, ...updates };
        return db.property_settings;
      });
      const calendars = await syncCalendars();
      revalidatePath('/', 'layout');
      return NextResponse.json({ settings, calendars });
    }

    return NextResponse.json({ error: 'Unsupported settings action.' }, { status: 400 });
  } catch (err) {
    console.error('PATCH /api/admin/settings error:', err);
    return NextResponse.json({ error: 'Failed to update settings.' }, { status: 500 });
  }
}
