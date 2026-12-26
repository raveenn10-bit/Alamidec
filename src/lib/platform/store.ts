import { readRecord, updateRecord } from '../db/backend';
import { defaultDocs, type DocKey, type PlatformDocs } from './schema';

/** Settings-style modules (AI, marketing, pages, brand…). Each is one record in the shared storage layer. */
const recordKey = (key: DocKey) => `doc_${key}`;

/** Merge stored value onto defaults so new fields added later always exist. */
function withDefaults<K extends DocKey>(key: K, stored: unknown): PlatformDocs[K] {
  const def = defaultDocs()[key];
  if (stored === undefined || stored === null) return def;
  if (Array.isArray(def)) return stored as PlatformDocs[K];
  if (typeof def === 'object') {
    const merged: Record<string, unknown> = { ...(def as object), ...(stored as object) };
    for (const [k, v] of Object.entries(def as unknown as Record<string, unknown>)) {
      if (v && typeof v === 'object' && !Array.isArray(v) && merged[k] && typeof merged[k] === 'object') {
        merged[k] = { ...(v as object), ...(merged[k] as object) };
      }
    }
    return merged as unknown as PlatformDocs[K];
  }
  return stored as PlatformDocs[K];
}

export async function getDoc<K extends DocKey>(key: K): Promise<PlatformDocs[K]> {
  try {
    return withDefaults(key, (await readRecord(recordKey(key)))?.data);
  } catch (err) {
    // A database hiccup must not fail a deployment; pages refresh from the database afterwards.
    if (process.env.NEXT_PHASE === 'phase-production-build') return withDefaults(key, null);
    throw err;
  }
}

export async function getDocs<K extends DocKey>(keys: K[]): Promise<Pick<PlatformDocs, K>> {
  const out = {} as Pick<PlatformDocs, K>;
  await Promise.all(keys.map(async (k) => { out[k] = await getDoc(k); }));
  return out;
}

export async function setDoc<K extends DocKey>(key: K, value: PlatformDocs[K]): Promise<void> {
  await updateRecord<PlatformDocs[K], void>(recordKey(key), () => value, () => value, () => ({ result: undefined }));
}

/** Safe read-modify-write. `fn` may run again if another server saved first. */
export async function updateDoc<K extends DocKey, T>(key: K, fn: (doc: PlatformDocs[K]) => T): Promise<T> {
  return updateRecord<PlatformDocs[K], T>(recordKey(key), () => withDefaults(key, null), (d) => withDefaults(key, d), (doc) => ({ result: fn(doc) }));
}

export function newId(prefix = ''): string {
  return `${prefix}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}
