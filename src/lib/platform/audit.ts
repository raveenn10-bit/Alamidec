import { getSupabaseAdmin, isSupabaseConfigured, mutateLocalDb } from '../db/store';

export async function audit(actor: string, action: string, entity: string, details: Record<string, unknown> = {}) {
  try {
    if (isSupabaseConfigured()) {
      await getSupabaseAdmin()!.from('audit_logs').insert({ actor_email: actor, action, entity_type: entity, entity_id: '', details });
      return;
    }
    await mutateLocalDb(actor, action, entity, () => undefined);
  } catch (err) {
    console.error('audit failed', err);
  }
}
