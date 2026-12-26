import fs from 'fs';
import path from 'path';
import { Pool } from 'pg';

/**
 * One storage layer for the whole app.
 * - DATABASE_URL / POSTGRES_URL set → Postgres (Neon, Vercel Postgres, Supabase…). Tables are created automatically.
 * - otherwise → JSON files (./data locally; /tmp on Vercel, which is NOT durable).
 * Every record carries a version, so two servers can never overwrite each other's changes.
 */
export type StorageMode = 'postgres' | 'local-file' | 'ephemeral';

const url = () => process.env.DATABASE_URL || process.env.POSTGRES_URL || '';

export function storageMode(): StorageMode {
  if (/^postgres(ql)?:\/\//.test(url())) return 'postgres';
  return process.env.VERCEL ? 'ephemeral' : 'local-file';
}

export interface VersionedRecord<T> { data: T; version: number }

/* ---------------- Postgres ---------------- */

const g = globalThis as unknown as { __alamiPool?: Pool; __alamiReady?: Promise<void> };

async function pg(): Promise<Pool> {
  if (!g.__alamiPool) {
    g.__alamiPool = new Pool({ connectionString: url(), max: 3, idleTimeoutMillis: 10_000, connectionTimeoutMillis: 10_000 });
    g.__alamiPool.on('error', (e) => console.error('postgres pool', e.message));
  }
  const pool = g.__alamiPool;
  if (!g.__alamiReady) {
    g.__alamiReady = pool
      .query(
        `CREATE TABLE IF NOT EXISTS alami_records (key text PRIMARY KEY, data jsonb NOT NULL, version integer NOT NULL, updated_at timestamptz NOT NULL DEFAULT now());
         CREATE TABLE IF NOT EXISTS alami_media (id text PRIMARY KEY, mime text NOT NULL, bytes bytea NOT NULL, created_at timestamptz NOT NULL DEFAULT now());`
      )
      .then(() => undefined)
      .catch(async (e) => {
        // Two servers creating the tables at the same moment can collide; the tables then exist.
        const ok = await pool.query("SELECT to_regclass('alami_records') a, to_regclass('alami_media') b").catch(() => null);
        if (ok?.rows[0]?.a && ok.rows[0].b) return;
        g.__alamiReady = undefined;
        throw e;
      });
  }
  await g.__alamiReady;
  return pool;
}

/* ---------------- Files ---------------- */

const DIR = process.env.VERCEL ? path.join('/tmp', 'alami-data') : path.join(process.cwd(), 'data');
const recordFile = (key: string) => path.join(DIR, `${key.replace(/[^a-z0-9_-]/gi, '')}.v2.json`);

function writeAtomic(file: string, content: string | Buffer) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.${Math.random().toString(36).slice(2)}.tmp`;
  fs.writeFileSync(tmp, content);
  fs.renameSync(tmp, file);
}

/* ---------------- Records ---------------- */

export async function readRecord<T>(key: string): Promise<VersionedRecord<T> | null> {
  if (storageMode() === 'postgres') {
    const r = await (await pg()).query('SELECT data, version FROM alami_records WHERE key = $1', [key]);
    return r.rows[0] ? { data: r.rows[0].data as T, version: r.rows[0].version } : null;
  }
  const file = recordFile(key);
  if (!fs.existsSync(file)) return null;
  return JSON.parse(fs.readFileSync(file, 'utf-8')) as VersionedRecord<T>;
}

/** Writes only if nobody changed the record since `expected` was read (null = must not exist yet). */
async function writeRecord(key: string, data: unknown, expected: number | null): Promise<boolean> {
  if (storageMode() === 'postgres') {
    const pool = await pg();
    const json = JSON.stringify(data).replace(/\\u0000/g, '');
    const r = expected === null
      ? await pool.query('INSERT INTO alami_records (key, data, version) VALUES ($1, $2::jsonb, 1) ON CONFLICT (key) DO NOTHING', [key, json])
      : await pool.query('UPDATE alami_records SET data = $2::jsonb, version = version + 1, updated_at = now() WHERE key = $1 AND version = $3', [key, json, expected]);
    return r.rowCount === 1;
  }
  const current = await readRecord(key);
  if ((current?.version ?? null) !== expected) return false;
  writeAtomic(recordFile(key), JSON.stringify({ data, version: (expected ?? 0) + 1 }));
  return true;
}

const locks = new Map<string, Promise<unknown>>();

/**
 * Safe read-modify-write. `fn` gets a private copy and may run again if another server saved first,
 * so it must not have outside effects. Return `skip: true` to leave the record unchanged.
 */
export async function updateRecord<T, R>(key: string, initial: () => T, normalise: (stored: T) => T, fn: (data: T) => { result: R; skip?: boolean }): Promise<R> {
  const run = async () => {
    for (let attempt = 0; attempt < 12; attempt += 1) {
      const current = await readRecord<T>(key);
      const data = current ? normalise(current.data) : initial();
      const { result, skip } = fn(data);
      if (skip || (await writeRecord(key, data, current?.version ?? null))) return result;
      await new Promise((r) => setTimeout(r, 15 + Math.random() * 60 * (attempt + 1)));
    }
    throw new Error('The data is being changed by someone else. Please try again.');
  };
  const next = (locks.get(key) || Promise.resolve()).then(run, run);
  locks.set(key, next.catch(() => undefined));
  return next;
}

/* ---------------- Uploaded photos ---------------- */

export async function saveMedia(id: string, mime: string, bytes: Buffer): Promise<void> {
  if (storageMode() === 'postgres') {
    await (await pg()).query('INSERT INTO alami_media (id, mime, bytes) VALUES ($1, $2, $3)', [id, mime, bytes]);
    return;
  }
  writeAtomic(path.join(DIR, 'media', id), bytes);
}

export async function readMedia(id: string): Promise<{ mime: string; bytes: Buffer } | null> {
  if (storageMode() === 'postgres') {
    const r = await (await pg()).query('SELECT mime, bytes FROM alami_media WHERE id = $1', [id]);
    return r.rows[0] || null;
  }
  const file = path.join(DIR, 'media', id);
  if (!fs.existsSync(file)) return null;
  return { mime: `image/${id.split('.').pop()!.replace('jpg', 'jpeg')}`, bytes: fs.readFileSync(file) };
}

export async function deleteMedia(id: string): Promise<void> {
  if (storageMode() === 'postgres') {
    await (await pg()).query('DELETE FROM alami_media WHERE id = $1', [id]);
    return;
  }
  fs.rmSync(path.join(DIR, 'media', id), { force: true });
}

export async function testStorage(): Promise<string> {
  if (storageMode() !== 'postgres') throw new Error('No database connected (DATABASE_URL is not set).');
  const r = await (await pg()).query('SELECT count(*)::int n FROM alami_records');
  return `Database connected. ${r.rows[0].n} saved record groups.`;
}
