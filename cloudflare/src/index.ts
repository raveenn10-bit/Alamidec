/**
 * ALAMI Villas Cloudflare backend (prepared, not deployed).
 * Endpoints (Bearer BACKEND_TOKEN required except /health):
 *  GET  /health                       binding health
 *  GET  /availability?checkin&checkout
 *  POST /bookings                     transactional, idempotent, double-booking-proof
 *  PUT  /media/:key                   upload to R2 (images/videos/docs, 25 MB max)
 *  GET  /docs/:key  PUT /docs/:key    platform documents
 */
interface Env { DB: D1Database; MEDIA: R2Bucket; BACKEND_TOKEN: string }

const json = (d: unknown, status = 200) => new Response(JSON.stringify(d), { status, headers: { 'content-type': 'application/json' } });
const ISO = /^\d{4}-\d{2}-\d{2}$/;

function nights(a: string, b: string): string[] {
  const out: string[] = [];
  for (let d = new Date(`${a}T00:00:00Z`); d < new Date(`${b}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + 1)) out.push(d.toISOString().slice(0, 10));
  return out;
}

function authorised(req: Request, env: Env): boolean {
  const h = req.headers.get('authorization') || '';
  return Boolean(env.BACKEND_TOKEN) && h === `Bearer ${env.BACKEND_TOKEN}`;
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    if (url.pathname === '/health') {
      let d1 = false, r2 = false;
      try { await env.DB.prepare('SELECT 1').first(); d1 = true; } catch { /* */ }
      try { await env.MEDIA.head('health-check'); r2 = true; } catch { /* */ }
      return json({ ok: true, d1, r2 });
    }
    if (!authorised(req, env)) return json({ error: 'Unauthorized' }, 401);

    if (url.pathname === '/availability' && req.method === 'GET') {
      const a = url.searchParams.get('checkin') || '', b = url.searchParams.get('checkout') || '';
      if (!ISO.test(a) || !ISO.test(b) || b <= a) return json({ error: 'Invalid dates' }, 400);
      const n = nights(a, b);
      const taken = await env.DB.prepare(`SELECT night FROM booked_nights WHERE night IN (${n.map(() => '?').join(',')})`).bind(...n).all();
      const blocked = await env.DB.prepare('SELECT id FROM availability_blocks WHERE start_date < ? AND end_date > ? LIMIT 1').bind(b, a).first();
      return json({ available: !taken.results.length && !blocked });
    }

    if (url.pathname === '/bookings' && req.method === 'POST') {
      const body = (await req.json()) as Record<string, string | number>;
      const a = String(body.checkin_date), b = String(body.checkout_date);
      if (!ISO.test(a) || !ISO.test(b) || b <= a) return json({ error: 'Invalid dates' }, 400);
      const key = String(body.idempotency_key || crypto.randomUUID());
      const existing = await env.DB.prepare('SELECT * FROM bookings WHERE idempotency_key = ?').bind(key).first();
      if (existing) return json({ booking: existing, idempotent: true });
      const id = crypto.randomUUID();
      const stmts = [
        env.DB.prepare('INSERT INTO bookings (id, booking_ref, guest_name, guest_email, checkin_date, checkout_date, nights, guests_count, status, source, idempotency_key) VALUES (?,?,?,?,?,?,?,?,?,?,?)')
          .bind(id, `ALM-${id.slice(0, 6).toUpperCase()}`, String(body.guest_name || ''), String(body.guest_email || ''), a, b, nights(a, b).length, Number(body.guests_count) || 2, 'Confirmed', String(body.source || 'Website'), key),
        ...nights(a, b).map((n) => env.DB.prepare('INSERT INTO booked_nights (night, booking_id) VALUES (?, ?)').bind(n, id)),
      ];
      try {
        await env.DB.batch(stmts); // atomic: any taken night aborts the whole batch
      } catch {
        return json({ error: 'Dates no longer available' }, 409);
      }
      return json({ booking: { id, checkin_date: a, checkout_date: b } }, 201);
    }

    const media = url.pathname.match(/^\/media\/([\w\-./]{1,200})$/);
    if (media && req.method === 'PUT') {
      const type = req.headers.get('content-type') || '';
      if (!/^(image\/(jpeg|png|webp|avif)|video\/(mp4|webm)|application\/pdf)$/.test(type)) return json({ error: 'Unsupported type' }, 415);
      const len = Number(req.headers.get('content-length') || 0);
      if (!len || len > 25 * 1024 * 1024) return json({ error: 'Too large' }, 413);
      await env.MEDIA.put(media[1], req.body, { httpMetadata: { contentType: type } });
      return json({ ok: true, key: media[1] });
    }

    const doc = url.pathname.match(/^\/docs\/([a-z_]{1,40})$/);
    if (doc && req.method === 'GET') {
      const row = await env.DB.prepare('SELECT data FROM app_documents WHERE key = ?').bind(doc[1]).first<{ data: string }>();
      return json({ data: row ? JSON.parse(row.data) : null });
    }
    if (doc && req.method === 'PUT') {
      const data = await req.text();
      if (data.length > 1_500_000) return json({ error: 'Too large' }, 413);
      await env.DB.prepare('INSERT INTO app_documents (key, data, updated_at) VALUES (?, ?, CURRENT_TIMESTAMP) ON CONFLICT(key) DO UPDATE SET data = excluded.data, updated_at = CURRENT_TIMESTAMP').bind(doc[1], data).run();
      return json({ ok: true });
    }
    return json({ error: 'Not found' }, 404);
  },

  async scheduled(_e: ScheduledEvent, env: Env): Promise<void> {
    // Scheduled housekeeping (iCal sync hook, cleanup). Logged for monitoring.
    await env.DB.prepare('INSERT INTO automation_logs (job, ok, message) VALUES (?, 1, ?)').bind('cron', 'heartbeat').run();
  },
};
