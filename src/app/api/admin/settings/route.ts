import { revalidatePath } from 'next/cache';
import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { getAdminSession, hashPassword } from '@/lib/auth';
import { sanitizeText } from '@/lib/dates';
import {
  getFullDatabase,
  getSupabaseAdmin,
  isSupabaseConfigured,
  mutateLocalDb,
} from '@/lib/db/store';
import type { AdminRole } from '@/lib/types';

export async function GET() {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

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
  revalidatePath('/', 'layout');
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
      if (isSupabaseConfigured()) {
        const sb = getSupabaseAdmin()!;
        await sb
          .from('admin_users')
          .update({ password_hash: passwordHash, updated_at: now })
          .eq('id', session.sub);
      } else {
        await mutateLocalDb(session.email, 'password_changed', 'admin_user', (db) => {
          const u = db.admin_users.find((a) => a.id === session.sub);
          if (u) {
            u.password_hash = passwordHash;
            u.updated_at = now;
          }
        });
      }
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
      if (isSupabaseConfigured()) {
        const sb = getSupabaseAdmin()!;
        const { error } = await sb.from('admin_users').insert({
          email,
          full_name: fullName,
          role,
          password_hash: passwordHash,
          is_active: true,
        });
        if (error) return NextResponse.json({ error: error.message }, { status: 400 });
      } else {
        await mutateLocalDb(session.email, 'staff_added', 'admin_user', (db) => {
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
        });
      }
      return NextResponse.json({ ok: true }, { status: 201 });
    }

    if (body.action === 'update_guest' && body.guest_id) {
      const notes = sanitizeText(body.notes, 1000);
      if (isSupabaseConfigured()) {
        const sb = getSupabaseAdmin()!;
        await sb.from('guests').update({ notes, updated_at: now }).eq('id', body.guest_id);
      } else {
        await mutateLocalDb(session.email, 'guest_notes_updated', 'guest', (db) => {
          const g = db.guests.find((x) => x.id === body.guest_id);
          if (g) {
            g.notes = notes;
            g.updated_at = now;
          }
        });
      }
      return NextResponse.json({ ok: true });
    }

    if (body.settings) {
      const s = body.settings;
      const updates = {
        brand_name: sanitizeText(s.brand_name, 100) || 'ALAMI Villas',
        address: sanitizeText(s.address, 240),
        max_guests: Math.max(1, Math.min(4, Number(s.max_guests) || 4)),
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
      if (isSupabaseConfigured()) {
        const sb = getSupabaseAdmin()!;
        const { data, error } = await sb
          .from('property_settings')
          .update(updates)
          .eq('id', 1)
          .select('*')
          .single();
        if (error) return NextResponse.json({ error: error.message }, { status: 500 });
        return NextResponse.json({ settings: data });
      }
      const settings = await mutateLocalDb(session.email, 'settings_updated', 'property_settings', (db) => {
        db.property_settings = { ...db.property_settings, ...updates };
        return db.property_settings;
      });
      return NextResponse.json({ settings });
    }

    return NextResponse.json({ error: 'Unsupported settings action.' }, { status: 400 });
  } catch (err) {
    console.error('PATCH /api/admin/settings error:', err);
    return NextResponse.json({ error: 'Failed to update settings.' }, { status: 500 });
  }
}
