import { NextResponse } from 'next/server';
import { getAdminSession, type AdminSessionPayload } from '../auth';
import { MANAGER_WRITE_DOCS, RESTRICTED_DOCS, type DocKey } from './schema';

export function canRead(role: string, key: DocKey): boolean {
  if (RESTRICTED_DOCS.includes(key)) return false; // internal records, not exposed in the client's admin
  return true;
}
export function canWrite(role: string, key: DocKey): boolean {
  if (RESTRICTED_DOCS.includes(key)) return false; // internal records, not exposed in the client's admin
  if (MANAGER_WRITE_DOCS.includes(key)) return role !== 'staff';
  return true;
}

export async function requireAdmin(): Promise<
  { session: AdminSessionPayload; error?: undefined } | { session?: undefined; error: NextResponse }
> {
  const session = await getAdminSession();
  if (!session) return { error: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) };
  return { session };
}

/** Same-origin check for state-changing admin requests (CSRF defence on top of SameSite cookie). */
export function sameOrigin(req: Request): boolean {
  const origin = req.headers.get('origin');
  if (!origin) return true;
  try {
    return new URL(origin).host === req.headers.get('host');
  } catch {
    return false;
  }
}
