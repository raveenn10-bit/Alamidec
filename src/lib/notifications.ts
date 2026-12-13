import { logNotification } from './db/store';
import type { Booking, PropertySettings } from './types';

async function sendResendEmail(to: string, subject: string, html: string): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey || !to) return false;
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM || 'ALAMI Villas <reservations@alamivillas.com>',
        to: [to],
        subject,
        html,
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function dispatchBookingNotifications(
  event: 'created' | 'confirmed' | 'cancelled',
  booking: Booking,
  settings: PropertySettings
) {
  const subjectMap = {
    created: `New Reservation Request (${booking.booking_ref}) — ALAMI Villas`,
    confirmed: `Reservation Confirmed (${booking.booking_ref}) — ALAMI Villas`,
    cancelled: `Reservation Cancelled (${booking.booking_ref}) — ALAMI Villas`,
  };
  const subject = subjectMap[event];

  if (settings.notify_admin_email && settings.contact_email) {
    const sent = await sendResendEmail(
      settings.contact_email,
      `[Admin] ${subject}`,
      `<p>Booking <strong>${booking.booking_ref}</strong> for <strong>${booking.guest_name}</strong> (${booking.checkin_date} to ${booking.checkout_date}, ${booking.guests_count} guests) is now <strong>${booking.status}</strong>.</p>`
    );
    await logNotification({
      channel: 'email_admin',
      recipient: settings.contact_email,
      subject: `[Admin] ${subject}`,
      status: sent ? 'sent' : 'logged_unconfigured',
      payload: { booking_ref: booking.booking_ref, event },
    });
  }

  if (settings.notify_guest_email && booking.guest_email) {
    const sent = await sendResendEmail(
      booking.guest_email,
      subject,
      `<div style="font-family:Georgia,serif;color:#201D19;max-width:560px;margin:0 auto;padding:24px;background:#F5EFE5;">
        <h2 style="margin:0 0 12px;">ALAMI Villas · Mihiripenna, Galle</h2>
        <p>Dear ${booking.guest_name},</p>
        <p>Your reservation <strong>${booking.booking_ref}</strong> (${booking.checkin_date} to ${booking.checkout_date}, ${booking.nights} nights) is currently <strong>${booking.status}</strong>.</p>
        <p>Check-in: 2:00 PM · Check-out: 11:00 AM (Asia/Colombo)</p>
      </div>`
    );
    await logNotification({
      channel: 'email_guest',
      recipient: booking.guest_email,
      subject,
      status: sent ? 'sent' : 'logged_unconfigured',
      payload: { booking_ref: booking.booking_ref, event },
    });
  }
}
