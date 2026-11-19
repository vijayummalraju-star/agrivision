/// <reference types="node" />
/**
 * Shared setup for the PGlite database tests: the real
 * `supabase/migrations/*.sql` + `supabase/seed.sql` applied on top of
 * `supabase-shim.sql`, and helpers to run SQL as one of Supabase's API roles.
 */
import fs from 'node:fs';
import path from 'node:path';
import { PGlite, type Transaction } from '@electric-sql/pglite';
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto';

const ROOT = path.resolve(__dirname, '../..');
const MIGRATIONS_DIR = path.join(ROOT, 'supabase/migrations');

export const USER_A = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
export const USER_B = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

export type Who =
  | { role: 'anon' }
  | { role: 'service_role' }
  | { role: 'authenticated'; userId: string };

export const asA: Who = { role: 'authenticated', userId: USER_A };
export const asB: Who = { role: 'authenticated', userId: USER_B };
export const asAnon: Who = { role: 'anon' };
export const asService: Who = { role: 'service_role' };

function readSql(file: string): string {
  return fs.readFileSync(file, 'utf8');
}

export async function createDatabase(): Promise<PGlite> {
  const db = await PGlite.create({ extensions: { pgcrypto } });
  await db.exec(readSql(path.join(__dirname, 'supabase-shim.sql')));
  const migrations = fs
    .readdirSync(MIGRATIONS_DIR)
    .filter((f) => f.endsWith('.sql'))
    .sort();
  for (const file of migrations) {
    try {
      await db.exec(readSql(path.join(MIGRATIONS_DIR, file)));
    } catch (err) {
      throw new Error(`Migration ${file} failed: ${(err as Error).message}`);
    }
  }
  await db.exec(readSql(path.join(ROOT, 'supabase/seed.sql')));
  return db;
}

/** Runs `sql` in a transaction with the role and JWT claims of `who`. */
export async function as<T = Record<string, unknown>>(
  db: PGlite,
  who: Who,
  sql: string,
  params: unknown[] = [],
): Promise<{ rows: T[]; affectedRows: number }> {
  return db.transaction(async (tx: Transaction) => {
    const claims =
      who.role === 'authenticated' ? { sub: who.userId, role: who.role } : { role: who.role };
    await tx.query(`SELECT set_config('request.jwt.claims', $1, true)`, [JSON.stringify(claims)]);
    await tx.exec(`SET LOCAL ROLE ${who.role}`);
    const res = await tx.query<T>(sql, params);
    return { rows: res.rows, affectedRows: res.affectedRows ?? 0 };
  });
}

export const DENIED = /row-level security|permission denied/;

/** A write is blocked if it either errors with a privilege/RLS error or touches no rows. */
export async function expectNoEffect(write: Promise<{ affectedRows: number }>): Promise<void> {
  const outcome = await write.then(
    (res) => res.affectedRows,
    (err: Error) => err,
  );
  if (outcome instanceof Error) {
    expect(outcome.message).toMatch(DENIED);
  } else {
    expect(outcome).toBe(0);
  }
}

export async function count(db: PGlite, sql: string, params: unknown[] = []): Promise<number> {
  const res = await db.query<{ n: number }>(`SELECT count(*)::int AS n FROM (${sql}) q`, params);
  return res.rows[0].n;
}
