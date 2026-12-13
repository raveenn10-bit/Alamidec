import { NextRequest, NextResponse } from 'next/server';
import { getAdminSession } from '@/lib/auth';
import { recordPaymentAtomic } from '@/lib/db/store';

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const body = await req.json();
    const result = await recordPaymentAtomic(
      {
        booking_id: body.booking_id,
        amount: Number(body.amount),
        currency: body.currency === 'LKR' ? 'LKR' : 'USD',
        payment_date: body.payment_date,
        payment_method: body.payment_method,
        payment_reference: body.payment_reference,
        notes: body.notes,
      },
      session.email
    );

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    console.error('POST /api/admin/payments error:', err);
    return NextResponse.json({ error: 'Failed to record payment.' }, { status: 500 });
  }
}
