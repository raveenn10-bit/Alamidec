import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { getAdminSession } from '@/lib/auth';
import { isValidIsoDate, sanitizeText } from '@/lib/dates';
import { getSupabaseAdmin, isSupabaseConfigured, mutateLocalDb } from '@/lib/db/store';
import type { PricingRule } from '@/lib/types';

export async function PATCH(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const body = await req.json();
    const now = new Date().toISOString();
    const numOrNull = (v: unknown) =>
      v === null || v === '' || v === undefined ? null : Number(v);

    const updates = {
      default_currency: (body.default_currency === 'LKR' ? 'LKR' : 'USD') as 'USD' | 'LKR',
      lkr_per_usd: Math.max(1, Number(body.lkr_per_usd) || 300),
      inquiry_only_pricing: Boolean(body.inquiry_only_pricing),
      base_nightly_usd: numOrNull(body.base_nightly_usd),
      base_nightly_lkr: numOrNull(body.base_nightly_lkr),
      weekend_nightly_usd: numOrNull(body.weekend_nightly_usd),
      weekend_nightly_lkr: numOrNull(body.weekend_nightly_lkr),
      min_stay_nights: Math.max(1, Number(body.min_stay_nights) || 1),
      advance_payment_percent: Math.min(100, Math.max(0, Number(body.advance_payment_percent) || 50)),
      cleaning_fee_usd: Math.max(0, Number(body.cleaning_fee_usd) || 0),
      service_charge_percent: Math.min(50, Math.max(0, Number(body.service_charge_percent) || 0)),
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

    const settings = await mutateLocalDb(session.email, 'pricing_updated', 'property_settings', (db) => {
      db.property_settings = { ...db.property_settings, ...updates };
      return db.property_settings;
    });
    return NextResponse.json({ settings });
  } catch (err) {
    console.error('PATCH /api/admin/pricing error:', err);
    return NextResponse.json({ error: 'Failed to update pricing.' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const body = await req.json();
    const name = sanitizeText(body.name, 100);
    const startDate = body.start_date;
    const endDate = body.end_date;
    if (!name || !isValidIsoDate(startDate) || !isValidIsoDate(endDate) || endDate < startDate) {
      return NextResponse.json({ error: 'Valid rule name and date range required.' }, { status: 400 });
    }

    const ruleType = ['seasonal', 'special_date', 'discount'].includes(body.rule_type)
      ? body.rule_type
      : 'seasonal';

    const record = {
      name,
      rule_type: ruleType as PricingRule['rule_type'],
      start_date: startDate,
      end_date: endDate,
      nightly_usd: body.nightly_usd ? Number(body.nightly_usd) : null,
      nightly_lkr: body.nightly_lkr ? Number(body.nightly_lkr) : null,
      discount_percent: Number(body.discount_percent) || 0,
      min_stay_nights: Math.max(1, Number(body.min_stay_nights) || 1),
      is_active: true,
    };

    if (isSupabaseConfigured()) {
      const sb = getSupabaseAdmin()!;
      const { data, error } = await sb.from('pricing_rules').insert(record).select('*').single();
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ rule: data }, { status: 201 });
    }

    const rule = await mutateLocalDb(session.email, 'pricing_rule_created', 'pricing_rule', (db) => {
      const item: PricingRule = {
        id: crypto.randomUUID(),
        ...record,
        created_at: new Date().toISOString(),
      };
      db.pricing_rules.push(item);
      return item;
    });
    return NextResponse.json({ rule }, { status: 201 });
  } catch (err) {
    console.error('POST /api/admin/pricing error:', err);
    return NextResponse.json({ error: 'Failed to create pricing rule.' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const id = req.nextUrl.searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Rule id required.' }, { status: 400 });

  if (isSupabaseConfigured()) {
    const sb = getSupabaseAdmin()!;
    await sb.from('pricing_rules').delete().eq('id', id);
    return NextResponse.json({ ok: true });
  }

  await mutateLocalDb(session.email, 'pricing_rule_deleted', 'pricing_rule', (db) => {
    db.pricing_rules = db.pricing_rules.filter((r) => r.id !== id);
  });
  return NextResponse.json({ ok: true });
}
