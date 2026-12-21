import fs from 'fs';
import path from 'path';
import { getSupabaseAdmin, isSupabaseConfigured } from '../db/store';
import { defaultDocs, type DocKey, type PlatformDocs } from './schema';

/**
 * Document store for platform modules.
 * - Supabase configured → table `app_documents` (migration 010).
 * - Otherwise → local JSON file (./data locally, /tmp on Vercel: NOT durable).
 * A Cloudflare D1 adapter is prepared in /cloudflare (see docs/PLATFORM.md).
 */
const DIR = process.env.VERCEL ? path.join('/tmp', 'alami-data') : path.join(process.cwd(), 'data');
const FILE = path.join(DIR, 'platform.json');

let lock: Promise<void> = Promise.resolve();
function withLock<T>(fn: () => Promise<T>): Promise<T> {
  const next = lock.then(fn, fn);
  lock = next.then(() => undefined, () => undefined);
  return next;
}

function readFile(): Partial<PlatformDocs> {
  try {
    if (!fs.existsSync(FILE)) return {};
    return JSON.parse(fs.readFileSync(FILE, 'utf-8'));
  } catch {
    return {};
  }
}

function writeFile(all: Partial<PlatformDocs>) {
  if (!fs.existsSync(DIR)) fs.mkdirSync(DIR, { recursive: true });
  const tmp = `${FILE}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(all), 'utf-8');
  fs.renameSync(tmp, FILE);
}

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

let supabaseUnavailable = false;

export function platformStorageMode(): 'supabase' | 'local-file' | 'ephemeral' {
  if (isSupabaseConfigured() && !supabaseUnavailable) return 'supabase';
  return process.env.VERCEL ? 'ephemeral' : 'local-file';
}

export async function getDoc<K extends DocKey>(key: K): Promise<PlatformDocs[K]> {
  if (isSupabaseConfigured() && !supabaseUnavailable) {
    const sb = getSupabaseAdmin()!;
    const { data, error } = await sb.from('app_documents').select('data').eq('key', key).maybeSingle();
    if (!error) return withDefaults(key, data?.data);
    supabaseUnavailable = true; // table missing → fall back, reported in Integrations
    console.error('app_documents unavailable, using file store:', error.message);
  }
  return withDefaults(key, readFile()[key]);
}

export async function getDocs<K extends DocKey>(keys: K[]): Promise<Pick<PlatformDocs, K>> {
  const out = {} as Pick<PlatformDocs, K>;
  await Promise.all(keys.map(async (k) => { out[k] = await getDoc(k); }));
  return out;
}

export async function setDoc<K extends DocKey>(key: K, value: PlatformDocs[K]): Promise<void> {
  if (isSupabaseConfigured() && !supabaseUnavailable) {
    const sb = getSupabaseAdmin()!;
    const { error } = await sb
      .from('app_documents')
      .upsert({ key, data: value, updated_at: new Date().toISOString() });
    if (!error) return;
    supabaseUnavailable = true;
    console.error('app_documents write failed, using file store:', error.message);
  }
  await withLock(async () => {
    const all = readFile();
    (all as Record<string, unknown>)[key] = value;
    writeFile(all);
  });
}

/** Read-modify-write under a process lock. */
export async function updateDoc<K extends DocKey, T>(
  key: K,
  fn: (doc: PlatformDocs[K]) => T
): Promise<T> {
  return withLock(async () => {
    const doc = await getDoc(key);
    const result = fn(doc);
    if (isSupabaseConfigured() && !supabaseUnavailable) {
      const sb = getSupabaseAdmin()!;
      const { error } = await sb.from('app_documents').upsert({ key, data: doc, updated_at: new Date().toISOString() });
      if (!error) return result;
      supabaseUnavailable = true;
    }
    const all = readFile();
    (all as Record<string, unknown>)[key] = doc;
    writeFile(all);
    return result;
  });
}

export function newId(prefix = ''): string {
  return `${prefix}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}
