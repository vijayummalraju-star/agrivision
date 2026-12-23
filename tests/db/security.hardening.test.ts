/// <reference types="node" />
/**
 * Least-privilege rules for the Data API. The catalog checks go over every
 * object in `public`, so tables and functions added by later migrations are
 * held to the same rules.
 *
 * Run with: npm run test:db
 */
import fs from 'node:fs';
import path from 'node:path';
import type { PGlite } from '@electric-sql/pglite';
import {
  as,
  asA,
  asService,
  count,
  createDatabase,
  DENIED,
  expectNoEffect,
  USER_A,
  USER_B,
} from './harness';

/** Objects that belong to an extension (pgcrypto lives in `public` in PGlite). */
const NOT_FROM_EXTENSION = `NOT EXISTS (
  SELECT 1 FROM pg_depend d WHERE d.objid = p.oid AND d.deptype = 'e'
)`;

describe('Data API least privilege (PGlite)', () => {
  let db: PGlite;
  let plantA: string;
  let plantB: string;
  let scanA: string;
  let scanB: string;

  beforeAll(async () => {
    db = await createDatabase();
    await db.query(
      `INSERT INTO auth.users (id, email, raw_user_meta_data) VALUES
        ($1, 'a@example.test', '{}'),
        ($2, 'b@example.test', '{}')`,
      [USER_A, USER_B],
    );
    const plant = async (userId: string, name: string) =>
      (
        await db.query<{ id: string }>(
          'INSERT INTO public.plants (user_id, name) VALUES ($1, $2) RETURNING id',
          [userId, name],
        )
      ).rows[0].id;
    plantA = await plant(USER_A, 'A chilli');
    plantB = await plant(USER_B, 'B tomato');

    const scan = async (userId: string, storagePath: string) =>
      (
        await db.query<{ id: string }>(
          `INSERT INTO public.scans (user_id, storage_path, status)
           VALUES ($1, $2, 'completed') RETURNING id`,
          [userId, storagePath],
        )
      ).rows[0].id;
    scanA = await scan(USER_A, `${USER_A}/1700000010_scan.jpg`);
    scanB = await scan(USER_B, `${USER_B}/1700000010_scan.jpg`);
  }, 60_000);

  afterAll(async () => {
    await db?.close();
  });

  describe('catalog rules', () => {
    it('enables Row Level Security on every public table', async () => {
      const { rows } = await db.query(
        `SELECT c.relname FROM pg_class c
         JOIN pg_namespace n ON n.oid = c.relnamespace
         WHERE n.nspname = 'public' AND c.relkind IN ('r', 'p') AND NOT c.relrowsecurity`,
      );
      expect(rows).toEqual([]);
    });

    it('gives anon no privileges on any public table or view', async () => {
      const { rows } = await db.query(
        `SELECT c.relname FROM pg_class c
         JOIN pg_namespace n ON n.oid = c.relnamespace
         WHERE n.nspname = 'public' AND c.relkind IN ('r', 'p', 'v', 'm')
           AND has_table_privilege('anon', c.oid,
             'SELECT, INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER')`,
      );
      expect(rows).toEqual([]);
    });

    it('gives signed-in users no TRUNCATE, REFERENCES or TRIGGER privilege', async () => {
      const { rows } = await db.query(
        `SELECT c.relname FROM pg_class c
         JOIN pg_namespace n ON n.oid = c.relnamespace
         WHERE n.nspname = 'public' AND c.relkind IN ('r', 'p')
           AND has_table_privilege('authenticated', c.oid, 'TRUNCATE, REFERENCES, TRIGGER')`,
      );
      expect(rows).toEqual([]);
    });

    it('applies the same table defaults to tables created later', async () => {
      await db.exec('CREATE TABLE public.later_table (id int PRIMARY KEY)');
      try {
        const { rows } = await db.query<{ anon: boolean; truncate: boolean; select: boolean }>(
          `SELECT
             has_table_privilege('anon', 'public.later_table', 'SELECT') AS anon,
             has_table_privilege('authenticated', 'public.later_table', 'TRUNCATE') AS truncate,
             has_table_privilege('authenticated', 'public.later_table', 'SELECT') AS select`,
        );
        expect(rows[0]).toEqual({ anon: false, truncate: false, select: true });
      } finally {
        await db.exec('DROP TABLE public.later_table');
      }
    });

    it('lets only service_role run SECURITY DEFINER functions', async () => {
      const { rows } = await db.query(
        `SELECT p.proname FROM pg_proc p
         JOIN pg_namespace n ON n.oid = p.pronamespace
         WHERE n.nspname = 'public' AND p.prosecdef AND ${NOT_FROM_EXTENSION}
           AND (has_function_privilege('anon', p.oid, 'EXECUTE')
             OR has_function_privilege('authenticated', p.oid, 'EXECUTE'))`,
      );
      expect(rows).toEqual([]);
    });

    it('pins search_path on every function in public', async () => {
      const { rows } = await db.query(
        `SELECT p.proname FROM pg_proc p
         JOIN pg_namespace n ON n.oid = p.pronamespace
         WHERE n.nspname = 'public' AND ${NOT_FROM_EXTENSION}
           AND NOT EXISTS (
             SELECT 1 FROM unnest(coalesce(p.proconfig, '{}'::text[])) cfg
             WHERE cfg LIKE 'search_path=%'
           )`,
      );
      expect(rows).toEqual([]);
    });

    it('applies every policy to signed-in users or the service role only', async () => {
      const { rows } = await db.query(
        `SELECT tablename, policyname, roles FROM pg_policies
         WHERE schemaname = 'public'
           AND NOT (roles <@ ARRAY['authenticated', 'service_role']::name[])`,
      );
      expect(rows).toEqual([]);
    });
  });

  describe('daily AI budget', () => {
    const budget = async (user: string, userLimit: number, globalLimit: number) =>
      (
        await as<{ r: string }>(
          db,
          asService,
          `SELECT public.check_ai_daily_budget($1, 'budget_test', $2, $3) AS r`,
          [user, userLimit, globalLimit],
        )
      ).rows[0].r;

    it('stops one user, then the whole project, without charging a refused request', async () => {
      expect(await budget(USER_A, 2, 3)).toBe('allowed');
      expect(await budget(USER_A, 2, 3)).toBe('allowed');
      expect(await budget(USER_A, 2, 3)).toBe('user_limit');
      expect(await budget(USER_B, 2, 3)).toBe('allowed');
      expect(await budget(USER_B, 2, 3)).toBe('global_limit');
      const { rows } = await db.query<{ n: number }>(
        `SELECT request_count AS n FROM public.ai_user_daily_usage WHERE user_id = $1 AND action = 'budget_test'`,
        [USER_B],
      );
      expect(rows[0].n).toBe(1);
    });

    it('is not readable or callable by a signed-in user', async () => {
      await expect(as(db, asA, 'SELECT * FROM public.ai_global_daily_usage')).rejects.toThrow(DENIED);
      await expect(
        as(db, asA, `SELECT public.check_ai_daily_budget($1, 'x', 1, 1)`, [USER_A]),
      ).rejects.toThrow(DENIED);
    });
  });

  describe('app error reports', () => {
    const insert = `INSERT INTO public.app_errors (user_id, name, message, app_version, platform)
      VALUES ($1, 'TypeError', 'failed', '1.2.0', 'android 35')`;

    it('can be written for oneself only and never read back', async () => {
      await as(db, asA, insert, [USER_A]);
      await expect(as(db, asA, insert, [USER_B])).rejects.toThrow(DENIED);
      await expect(as(db, asA, 'SELECT * FROM public.app_errors')).rejects.toThrow(DENIED);
    });
  });

  describe('profiles', () => {
    it('lets a user change their own name, language and AI consent', async () => {
      const res = await as(
        db,
        asA,
        `UPDATE public.profiles SET display_name = 'Grower', locale = 'te', ai_consent_at = now()
         WHERE id = $1`,
        [USER_A],
      );
      expect(res.affectedRows).toBe(1);
    });

    it('lets a user store an avatar path in their own folder', async () => {
      const res = await as(db, asA, `UPDATE public.profiles SET avatar_url = $2 WHERE id = $1`, [
        USER_A,
        `${USER_A}/1700000000_avatar.jpg`,
      ]);
      expect(res.affectedRows).toBe(1);
    });

    it('rejects an external avatar URL or another user path', async () => {
      await expect(
        as(db, asA, `UPDATE public.profiles SET avatar_url = $2 WHERE id = $1`, [
          USER_A,
          'https://example.test/a.png',
        ]),
      ).rejects.toThrow(/profiles_avatar_path/);
      await expect(
        as(db, asA, `UPDATE public.profiles SET avatar_url = $2 WHERE id = $1`, [
          USER_A,
          `${USER_B}/avatar.jpg`,
        ]),
      ).rejects.toThrow(/profiles_avatar_path/);
    });

    it('grants update on avatar_url and no other profile columns', async () => {
      const { rows } = await db.query<{ col: string }>(
        `SELECT column_name AS col
         FROM information_schema.column_privileges
         WHERE table_schema = 'public' AND table_name = 'profiles'
           AND grantee = 'authenticated' AND privilege_type = 'UPDATE'`,
      );
      expect([...new Set(rows.map((row) => row.col))].sort()).toEqual([
        'ai_consent_at',
        'avatar_url',
        'display_name',
        'locale',
      ]);
    });

    it.each([
      ['created_at', `UPDATE public.profiles SET created_at = now() - interval '1 year' WHERE id = $1`],
      ['id', 'UPDATE public.profiles SET id = gen_random_uuid() WHERE id = $1'],
    ])('does not let a user change %s', async (_column, sql) => {
      await expect(as(db, asA, sql, [USER_A])).rejects.toThrow(/permission denied/);
    });

    it('does not let a user create or delete profile rows', async () => {
      await expect(
        as(db, asA, 'INSERT INTO public.profiles (id) VALUES ($1) ON CONFLICT DO NOTHING', [USER_A]),
      ).rejects.toThrow(/permission denied/);
      await expect(as(db, asA, 'DELETE FROM public.profiles WHERE id = $1', [USER_A])).rejects.toThrow(
        /permission denied/,
      );
    });

    it('rejects names over 80 characters and unsupported languages', async () => {
      await expect(
        as(db, asA, 'UPDATE public.profiles SET display_name = $2 WHERE id = $1', [USER_A, 'x'.repeat(81)]),
      ).rejects.toThrow(/profiles_display_name_len/);
      await expect(
        as(db, asA, `UPDATE public.profiles SET locale = 'fr' WHERE id = $1`, [USER_A]),
      ).rejects.toThrow(/profiles_locale_valid/);
    });

    it('trims and caps a long name chosen at signup instead of failing the signup', async () => {
      const id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
      await db.query(
        `INSERT INTO auth.users (id, email, raw_user_meta_data) VALUES ($1, 'c@example.test', $2)`,
        [id, JSON.stringify({ display_name: `  ${'y'.repeat(200)}  ` })],
      );
      const { rows } = await db.query<{ display_name: string }>(
        'SELECT display_name FROM public.profiles WHERE id = $1',
        [id],
      );
      expect(rows).toEqual([{ display_name: 'y'.repeat(80) }]);
    });
  });

  describe('plants', () => {
    it('can still be edited by their owner', async () => {
      const res = await as(db, asA, `UPDATE public.plants SET notes = 'watered' WHERE id = $1`, [plantA]);
      expect(res.affectedRows).toBe(1);
    });

    it('rejects names over 120 characters', async () => {
      await expect(
        as(db, asA, 'INSERT INTO public.plants (user_id, name) VALUES ($1, $2)', [USER_A, 'p'.repeat(121)]),
      ).rejects.toThrow(/plants_name_len/);
    });
  });

  describe('reminders', () => {
    const insert = `INSERT INTO public.reminders (user_id, plant_id, title, due_at)
                    VALUES ($1, $2, 'Inspect leaves', now() + interval '1 day')`;

    it('can be linked to the user own plant or to no plant', async () => {
      expect((await as(db, asA, insert, [USER_A, plantA])).affectedRows).toBe(1);
      expect((await as(db, asA, insert, [USER_A, null])).affectedRows).toBe(1);
    });

    it('cannot be linked to another user plant', async () => {
      await expect(as(db, asA, insert, [USER_A, plantB])).rejects.toThrow(DENIED);
    });

    it('cannot be moved onto another user plant later', async () => {
      await expectNoEffect(
        as(db, asA, 'UPDATE public.reminders SET plant_id = $1 WHERE user_id = $2', [plantB, USER_A]),
      );
      expect(
        await count(db, 'SELECT 1 FROM public.reminders WHERE plant_id = $1', [plantB]),
      ).toBe(0);
    });
  });

  describe('feedback', () => {
    const insert = `INSERT INTO public.feedback (user_id, scan_id, rating, comment)
                    VALUES ($1, $2, 5, 'helpful')`;

    it('can be linked to the user own scan or to no scan', async () => {
      expect((await as(db, asA, insert, [USER_A, scanA])).affectedRows).toBe(1);
      expect((await as(db, asA, insert, [USER_A, null])).affectedRows).toBe(1);
    });

    it('cannot be inserted referencing another user scan_id', async () => {
      await expect(as(db, asA, insert, [USER_A, scanB])).rejects.toThrow(DENIED);
      expect(
        await count(db, 'SELECT 1 FROM public.feedback WHERE user_id = $1 AND scan_id = $2', [
          USER_A,
          scanB,
        ]),
      ).toBe(0);
    });

    it('cannot update an existing feedback row to point scan_id at another user scan', async () => {
      await expectNoEffect(
        as(db, asA, 'UPDATE public.feedback SET scan_id = $1 WHERE user_id = $2', [scanB, USER_A]),
      );
      expect(
        await count(db, 'SELECT 1 FROM public.feedback WHERE user_id = $1 AND scan_id = $2', [
          USER_A,
          scanB,
        ]),
      ).toBe(0);
    });
  });

  describe('deleted scans', () => {
    it('are hidden from their owner and keep no notes or AI summary', async () => {
      const { rows: created } = await db.query<{ id: string }>(
        `INSERT INTO public.scans
           (user_id, plant_id, storage_path, status, crop_type, user_notes, plant_name,
            assessment_status, summary)
         VALUES ($1, $2, $3, 'completed', 'chili', 'spots on lower leaves', 'Chilli',
                 'possible_issue', 'Leaf spot')
         RETURNING id`,
        [USER_A, plantA, `${USER_A}/1700000002_scan.jpg`],
      );
      const scanId = created[0].id;

      await as(db, asService, 'SELECT public.delete_scan_cascade($1, $2)', [scanId, USER_A]);

      expect((await as(db, asA, 'SELECT id FROM public.scans WHERE id = $1', [scanId])).rows).toEqual(
        [],
      );
      const { rows } = await db.query(
        `SELECT status, plant_id, crop_type, user_notes, plant_name, assessment_status, summary
         FROM public.scans WHERE id = $1`,
        [scanId],
      );
      expect(rows).toEqual([
        {
          status: 'deleted',
          plant_id: null,
          crop_type: null,
          user_notes: null,
          plant_name: null,
          assessment_status: null,
          summary: null,
        },
      ]);
    });
  });

  describe('diseases', () => {
    it('populates category on every seeded verified disease and is idempotent on re-seed', async () => {
      const before = await db.query<{ id: string }>(
        'SELECT id FROM public.diseases WHERE verified = true ORDER BY common_name',
      );
      expect(before.rows.length).toBeGreaterThanOrEqual(20);
      expect(
        await count(db, 'SELECT 1 FROM public.diseases WHERE verified = true AND category IS NULL'),
      ).toBe(0);

      const seedSql = fs.readFileSync(
        path.resolve(__dirname, '../../supabase/seed.sql'),
        'utf8',
      );
      await db.exec(seedSql);

      const after = await db.query<{ id: string }>(
        'SELECT id FROM public.diseases WHERE verified = true ORDER BY common_name',
      );
      expect(after.rows).toEqual(before.rows);
    });

    it('has complete Telugu and Hindi text for every seeded entry, without chemical guidance', async () => {
      const { rows } = await db.query<{
        common_name: string;
        translations: Record<string, Record<string, string>>;
      }>('SELECT common_name, translations FROM public.diseases WHERE verified = true');
      const fields = ['common_name', 'management_cultural', 'prevention', 'symptoms'];
      for (const row of rows) {
        expect([row.common_name, Object.keys(row.translations).sort()]).toEqual([row.common_name, ['hi', 'te']]);
        for (const [locale, script] of [['te', /[\u0C00-\u0C7F]/], ['hi', /[\u0900-\u097F]/]] as const) {
          expect(Object.keys(row.translations[locale]).sort()).toEqual(fields);
          for (const field of fields) expect(row.translations[locale][field]).toMatch(script);
        }
      }
    });

    it('covers sugarcane, pests and nutrient problems', async () => {
      const total = (where: string) => count(db, `SELECT 1 FROM public.diseases WHERE verified = true AND ${where}`);
      expect(await total(`'sugarcane' = ANY (crops_affected)`)).toBeGreaterThanOrEqual(3);
      expect(await total(`category = 'pest'`)).toBeGreaterThanOrEqual(7);
      expect(await total(`category = 'nutrient'`)).toBeGreaterThanOrEqual(4);
    });

    it('allows at most two extra photos per scan and lets users write none', async () => {
      await expect(
        db.query(`UPDATE public.scans SET extra_paths = ARRAY['a','b','c'] WHERE id = $1`, [scanB]),
      ).rejects.toThrow(/scans_extra_paths_max/);
      await expect(
        as(db, asA, `UPDATE public.scans SET extra_paths = ARRAY['a'] WHERE id = $1`, [scanA]),
      ).rejects.toThrow(DENIED);
    });

    it('hides entries that have not been reviewed', async () => {
      await db.query(
        `INSERT INTO public.diseases (common_name, symptoms, verified)
         VALUES ('Unreviewed draft', 'draft text', false)`,
      );
      const { rows } = await as(
        db,
        asA,
        `SELECT common_name FROM public.diseases WHERE common_name = 'Unreviewed draft'`,
      );
      expect(rows).toEqual([]);
    });
  });
});
