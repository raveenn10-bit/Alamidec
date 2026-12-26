import { mutateLocalDb } from '../db/store';

export async function audit(actor: string, action: string, entity: string, details: Record<string, unknown> = {}) {
  try {
    await mutateLocalDb(actor, action, entity, () => undefined);
  } catch (err) {
    console.error('audit failed', err);
  }
}
