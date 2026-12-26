import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { checkRateLimit } from '@/lib/auth';
import { sanitizeText } from '@/lib/dates';
import { getFullDatabase, mutateLocalDb } from '@/lib/db/store';
import { dispatchInquiryNotification } from '@/lib/notifications';
import type { Inquiry } from '@/lib/types';

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get('x-forwarded-for') || 'local';
    if (!checkRateLimit(`inq:${ip}`, 20, 60_000)) {
      return NextResponse.json(
        { error: 'Too many inquiries sent. Please try again shortly.' },
        { status: 429 }
      );
    }

    const body = await req.json();
    const guestName = sanitizeText(body.guest_name, 120);
    const guestEmail = sanitizeText(body.guest_email, 160).toLowerCase();
    const guestPhone = sanitizeText(body.guest_phone, 40);
    const subject = sanitizeText(body.subject, 160) || 'Villa Inquiry';
    const message = sanitizeText(body.message, 2000);
    const inquiryType =
      body.inquiry_type === 'Booking Inquiry' || body.inquiry_type === 'Honeymoon'
        ? body.inquiry_type
        : 'Contact';

    if (!guestName || !guestEmail || !guestEmail.includes('@') || !message) {
      return NextResponse.json(
        { error: 'Name, valid email address, and message are required.' },
        { status: 400 }
      );
    }

    const now = new Date().toISOString();

    const inquiry = await mutateLocalDb<Inquiry>('public', 'inquiry_created', 'inquiry', (db) => {
      const item: Inquiry = {
        id: crypto.randomUUID(),
        inquiry_type: inquiryType,
        guest_name: guestName,
        guest_email: guestEmail,
        guest_phone: guestPhone,
        subject,
        message,
        status: 'New',
        internal_notes: '',
        created_at: now,
        updated_at: now,
      };
      db.inquiries.unshift(item);
      return item;
    });

    await dispatchInquiryNotification(inquiry, (await getFullDatabase()).property_settings).catch((e) => console.error('inquiry email', e));
    return NextResponse.json({ inquiry }, { status: 201 });
  } catch (err) {
    console.error('POST /api/inquiries error:', err);
    return NextResponse.json({ error: 'Unable to submit inquiry.' }, { status: 500 });
  }
}
