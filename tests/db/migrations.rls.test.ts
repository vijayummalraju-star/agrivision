/// <reference types="node" />
/**
 * Applies the real `supabase/migrations/*.sql` + `supabase/seed.sql` to an
 * in-process Postgres (PGlite, WASM) on top of `supabase-shim.sql`, then
 * checks RLS and function privileges as Supabase's API roles.
 *
 * Run with: npm run test:db
 */
import type { PGlite } from '@electric-sql/pglite';
import type {
  ChatMessage,
  Conversation,
  Disease,
  Feedback,
  Plant,
  Profile,
  Reminder,
  Scan,
  ScanResultRow,
} from '@/src/types/database';
import {
  as,
  asA,
  asAnon,
  asB,
  asService,
  count,
  createDatabase,
  DENIED,
  expectNoEffect,
  USER_A,
  USER_B,
} from './harness';

/** `satisfies` makes tsc fail if these drift from src/types/database.ts. */
const keys = <T>() => <K extends Record<keyof T, true>>(k: K & Record<Exclude<keyof K, keyof T>, never>) =>
  Object.keys(k).sort();

const TYPED_COLUMNS: Record<string, string[]> = {
  profiles: keys<Profile>()({
    id: true, display_name: true, avatar_url: true, locale: true, ai_consent_at: true,
    created_at: true, updated_at: true,
  }),
  plants: keys<Plant>()({
    id: true, user_id: true, name: true, species: true, crop_type: true, planting_date: true,
    notes: true, created_at: true, updated_at: true,
  }),
  scans: keys<Scan>()({
    id: true, user_id: true, plant_id: true, storage_path: true,
    extra_paths: true, mime_type: true, status: true,
    error_message: true, crop_type: true, user_notes: true, plant_name: true,
    assessment_status: true, summary: true, created_at: true, updated_at: true,
  }),
  scan_results: keys<ScanResultRow>()({
    id: true, scan_id: true, schema_version: true, payload: true, model_provider: true,
    model_name: true, translations: true, created_at: true,
  }),
  diseases: keys<Disease>()({
    id: true, common_name: true, scientific_name: true, category: true, crops_affected: true,
    symptoms: true,
    management_cultural: true, management_chemical: true, prevention: true, sources: true,
    translations: true,
    verified: true, created_at: true, updated_at: true,
  }),
  conversations: keys<Conversation>()({
    id: true, user_id: true, title: true, created_at: true, updated_at: true,
  }),
  chat_messages: keys<ChatMessage>()({
    id: true, conversation_id: true, role: true, content: true, metadata: true, created_at: true,
  }),
  reminders: keys<Reminder>()({
    id: true, user_id: true, plant_id: true, title: true, body: true, due_at: true, completed: true,
    recurrence: true, notification_id: true, created_at: true, updated_at: true,
  }),
  feedback: keys<Feedback>()({
    id: true, user_id: true, scan_id: true, rating: true, comment: true, created_at: true,
  }),
};

interface Fixture {
  plantB: string;
  scanB: string;
  scanA: string;
  conversationB: string;
  reminderB: string;
  feedbackB: string;
  objectPathB: string;
}

async function seedUsers(db: PGlite): Promise<Fixture> {
  await db.query(
    `INSERT INTO auth.users (id, email, raw_user_meta_data) VALUES
      ($1, 'a@example.test', '{"display_name":"Grower A"}'),
      ($2, 'b@example.test', '{}')`,
    [USER_A, USER_B],
  );

  const one = async (sql: string, params: unknown[]) =>
    (await db.query<{ id: string }>(sql, params)).rows[0].id;

  const plantB = await one(
    `INSERT INTO public.plants (user_id, name) VALUES ($1, 'B tomato') RETURNING id`,
    [USER_B],
  );
  const objectPathB = `${USER_B}/1700000000_scan.jpg`;
  const scanB = await one(
    `INSERT INTO public.scans (user_id, plant_id, storage_path, status)
     VALUES ($1, $2, $3, 'completed') RETURNING id`,
    [USER_B, plantB, objectPathB],
  );
  const scanA = await one(
    `INSERT INTO public.scans (user_id, storage_path, status)
     VALUES ($1, $2, 'completed') RETURNING id`,
    [USER_A, `${USER_A}/1700000000_scan.jpg`],
  );
  await db.query(
    `INSERT INTO public.scan_results (scan_id, payload) VALUES ($1, '{"plantName":"B"}'), ($2, '{"plantName":"A"}')`,
    [scanB, scanA],
  );
  const conversationB = await one(
    `INSERT INTO public.conversations (user_id, title) VALUES ($1, 'B chat') RETURNING id`,
    [USER_B],
  );
  await db.query(
    `INSERT INTO public.chat_messages (conversation_id, role, content) VALUES ($1, 'user', 'B secret question')`,
    [conversationB],
  );
  const reminderB = await one(
    `INSERT INTO public.reminders (user_id, plant_id, title, due_at)
     VALUES ($1, $2, 'Water', now() + interval '1 day') RETURNING id`,
    [USER_B, plantB],
  );
  const feedbackB = await one(
    `INSERT INTO public.feedback (user_id, scan_id, rating, comment) VALUES ($1, $2, 4, 'ok') RETURNING id`,
    [USER_B, scanB],
  );
  await db.query(
    `INSERT INTO public.usage_limits (user_id, action, window_start, request_count)
     VALUES ($1, 'analyze_plant', date_trunc('hour', now()), 3)`,
    [USER_B],
  );
  await db.query(
    `INSERT INTO storage.objects (bucket_id, name, owner) VALUES ('plant-images', $1, $2)`,
    [objectPathB, USER_B],
  );

  return { plantB, scanB, scanA, conversationB, reminderB, feedbackB, objectPathB };
}

describe('Supabase migrations + seed (PGlite)', () => {
  let db: PGlite;
  let fx: Fixture;

  beforeAll(async () => {
    db = await createDatabase();
    fx = await seedUsers(db);
  }, 60_000);

  afterAll(async () => {
    await db?.close();
  });

  it('applies seed data to the disease library', async () => {
    expect(await count(db, 'SELECT 1 FROM public.diseases')).toBeGreaterThanOrEqual(5);
    expect(await count(db, 'SELECT 1 FROM public.diseases WHERE verified = false')).toBe(0);
  });

  it('creates a profile for each new auth user', async () => {
    const { rows } = await db.query<{ id: string; display_name: string }>(
      'SELECT id, display_name FROM public.profiles ORDER BY id',
    );
    expect(rows).toEqual([
      { id: USER_A, display_name: 'Grower A' },
      { id: USER_B, display_name: 'b' },
    ]);
  });

  it.each(Object.keys(TYPED_COLUMNS))('src/types/database.ts matches %s columns', async (table) => {
    const { rows } = await db.query<{ column_name: string }>(
      `SELECT column_name FROM information_schema.columns
       WHERE table_schema = 'public' AND table_name = $1 ORDER BY column_name`,
      [table],
    );
    expect(rows.map((r) => r.column_name).sort()).toEqual(TYPED_COLUMNS[table]);
  });

  it('creates the plant-images bucket as private', async () => {
    const { rows } = await db.query<{ public: boolean }>(
      `SELECT public FROM storage.buckets WHERE id = 'plant-images'`,
    );
    expect(rows).toEqual([{ public: false }]);
  });

  describe('user A cannot read user B data', () => {
    const tables = [
      'profiles',
      'plants',
      'scans',
      'scan_results',
      'conversations',
      'chat_messages',
      'reminders',
      'feedback',
      'usage_limits',
    ];

    it.each(tables)('%s only returns rows owned by A', async (table) => {
      const total = await count(db, `SELECT 1 FROM public.${table}`);
      expect(total).toBeGreaterThan(0);

      const { rows: rowsB } = await as(db, asB, `SELECT * FROM public.${table}`);
      expect(rowsB.length).toBeGreaterThan(0);

      const { rows } = await as(db, asA, `SELECT * FROM public.${table}`);
      const leaked = JSON.stringify(rows).includes(USER_B) || JSON.stringify(rows).includes('"B');
      expect(leaked).toBe(false);
      for (const id of [fx.plantB, fx.scanB, fx.conversationB, fx.reminderB, fx.feedbackB]) {
        expect(JSON.stringify(rows)).not.toContain(id);
      }
    });

    it.each(tables)('anon cannot read %s', async (table) => {
      await expect(as(db, asAnon, `SELECT * FROM public.${table}`)).rejects.toThrow(
        /permission denied/,
      );
    });
  });

  describe('user A cannot modify user B data', () => {
    const cases: [string, string, () => string][] = [
      ['profiles', `UPDATE public.profiles SET display_name = 'pwned' WHERE id = $1`, () => USER_B],
      ['plants', `UPDATE public.plants SET name = 'pwned' WHERE id = $1`, () => fx.plantB],
      ['scans', `UPDATE public.scans SET status = 'failed' WHERE id = $1`, () => fx.scanB],
      [
        'scan_results',
        `UPDATE public.scan_results SET payload = '{}' WHERE scan_id = $1`,
        () => fx.scanB,
      ],
      [
        'conversations',
        `UPDATE public.conversations SET title = 'pwned' WHERE id = $1`,
        () => fx.conversationB,
      ],
      [
        'chat_messages',
        `UPDATE public.chat_messages SET content = 'pwned' WHERE conversation_id = $1`,
        () => fx.conversationB,
      ],
      ['reminders', `UPDATE public.reminders SET title = 'pwned' WHERE id = $1`, () => fx.reminderB],
      ['feedback', `UPDATE public.feedback SET comment = 'pwned' WHERE id = $1`, () => fx.feedbackB],
      [
        'usage_limits',
        `UPDATE public.usage_limits SET request_count = 0 WHERE user_id = $1`,
        () => USER_B,
      ],
    ];

    it.each(cases)('UPDATE on %s has no effect', async (_table, sql, id) => {
      await expectNoEffect(as(db, asA, sql, [id()]));
    });

    const deletes: [string, string, () => string][] = [
      ['plants', 'DELETE FROM public.plants WHERE id = $1', () => fx.plantB],
      ['scans', 'DELETE FROM public.scans WHERE id = $1', () => fx.scanB],
      ['scan_results', 'DELETE FROM public.scan_results WHERE scan_id = $1', () => fx.scanB],
      ['conversations', 'DELETE FROM public.conversations WHERE id = $1', () => fx.conversationB],
      [
        'chat_messages',
        'DELETE FROM public.chat_messages WHERE conversation_id = $1',
        () => fx.conversationB,
      ],
      ['reminders', 'DELETE FROM public.reminders WHERE id = $1', () => fx.reminderB],
      ['feedback', 'DELETE FROM public.feedback WHERE id = $1', () => fx.feedbackB],
      ['usage_limits', 'DELETE FROM public.usage_limits WHERE user_id = $1', () => USER_B],
      ['profiles', 'DELETE FROM public.profiles WHERE id = $1', () => USER_B],
    ];

    it.each(deletes)('DELETE on %s has no effect', async (_table, sql, id) => {
      await expectNoEffect(as(db, asA, sql, [id()]));
    });

    it('left all of user B data untouched', async () => {
      expect(await count(db, `SELECT 1 FROM public.plants WHERE name = 'B tomato'`)).toBe(1);
      expect(await count(db, `SELECT 1 FROM public.scans WHERE id = $1 AND status = 'completed'`, [fx.scanB])).toBe(1);
      expect(await count(db, `SELECT 1 FROM public.scan_results WHERE scan_id = $1`, [fx.scanB])).toBe(1);
      expect(await count(db, `SELECT 1 FROM public.chat_messages WHERE content = 'B secret question'`)).toBe(1);
      expect(await count(db, `SELECT 1 FROM public.reminders WHERE title = 'Water'`)).toBe(1);
      expect(await count(db, `SELECT 1 FROM public.feedback WHERE comment = 'ok'`)).toBe(1);
      expect(await count(db, `SELECT 1 FROM public.profiles WHERE display_name = 'pwned'`)).toBe(0);
      expect(await count(db, `SELECT 1 FROM public.usage_limits WHERE user_id = $1 AND request_count = 3`, [USER_B])).toBe(1);
    });

    const inserts: [string, string, () => unknown[]][] = [
      ['plants', `INSERT INTO public.plants (user_id, name) VALUES ($1, 'x')`, () => [USER_B]],
      [
        'reminders',
        `INSERT INTO public.reminders (user_id, title, due_at) VALUES ($1, 'x', now())`,
        () => [USER_B],
      ],
      ['feedback', `INSERT INTO public.feedback (user_id, rating) VALUES ($1, 1)`, () => [USER_B]],
      ['conversations', `INSERT INTO public.conversations (user_id) VALUES ($1)`, () => [USER_B]],
      [
        'chat_messages',
        `INSERT INTO public.chat_messages (conversation_id, role, content) VALUES ($1, 'user', 'x')`,
        () => [fx.conversationB],
      ],
      [
        'profiles',
        `INSERT INTO public.profiles (id) VALUES ($1) ON CONFLICT DO NOTHING`,
        () => [USER_B],
      ],
    ];

    it.each(inserts)('INSERT into %s for user B is rejected', async (_table, sql, params) => {
      await expect(as(db, asA, sql, params())).rejects.toThrow(DENIED);
    });
  });

  describe('server-owned tables are not writable by users', () => {
    it('user cannot insert their own scan (Edge Function creates scans)', async () => {
      await expect(
        as(db, asA, `INSERT INTO public.scans (user_id, storage_path) VALUES ($1, $2)`, [
          USER_A,
          `${USER_A}/forged.jpg`,
        ]),
      ).rejects.toThrow(DENIED);
    });

    it('user cannot change the status of their own scan', async () => {
      await expectNoEffect(
        as(db, asA, `UPDATE public.scans SET status = 'pending' WHERE id = $1`, [fx.scanA]),
      );
    });

    it('user cannot forge or edit AI results for their own scan', async () => {
      await expectNoEffect(
        as(db, asA, `UPDATE public.scan_results SET payload = '{"forged":true}' WHERE scan_id = $1`, [
          fx.scanA,
        ]),
      );
      await expect(
        as(db, asA, `INSERT INTO public.scan_results (scan_id, payload) VALUES ($1, '{}')`, [
          fx.scanA,
        ]),
      ).rejects.toThrow(DENIED);
    });

    it('user can still read their own scan and result', async () => {
      const { rows } = await as(db, asA, `SELECT payload FROM public.scan_results WHERE scan_id = $1`, [
        fx.scanA,
      ]);
      expect(rows).toEqual([{ payload: { plantName: 'A' } }]);
    });

    it('user cannot write usage_limits', async () => {
      await expect(
        as(
          db,
          asA,
          `INSERT INTO public.usage_limits (user_id, action, window_start) VALUES ($1, 'analyze_plant', now())`,
          [USER_A],
        ),
      ).rejects.toThrow(DENIED);
    });
  });

  describe('feedback can only be attached to the user own scan', () => {
    const insert = `INSERT INTO public.feedback (user_id, scan_id, rating) VALUES ($1, $2, 5)`;

    it('rejects feedback that points at another user scan', async () => {
      await expect(as(db, asA, insert, [USER_A, fx.scanB])).rejects.toThrow(DENIED);
      expect(
        await count(db, 'SELECT 1 FROM public.feedback WHERE user_id = $1 AND scan_id = $2', [
          USER_A,
          fx.scanB,
        ]),
      ).toBe(0);
    });

    it('accepts feedback on the user own scan and general feedback', async () => {
      expect((await as(db, asA, insert, [USER_A, fx.scanA])).affectedRows).toBe(1);
      expect((await as(db, asA, insert, [USER_A, null])).affectedRows).toBe(1);
    });

    it('cannot be re-pointed at another user scan later', async () => {
      await expectNoEffect(
        as(db, asA, 'UPDATE public.feedback SET scan_id = $1 WHERE user_id = $2', [fx.scanB, USER_A]),
      );
      expect(
        await count(db, 'SELECT 1 FROM public.feedback WHERE user_id = $1 AND scan_id = $2', [
          USER_A,
          fx.scanB,
        ]),
      ).toBe(0);
    });
  });

  describe('chat messages are written by the server only', () => {
    let conversationA: string;

    beforeAll(async () => {
      const { rows } = await as<{ id: string }>(
        db,
        asA,
        `INSERT INTO public.conversations (user_id, title) VALUES ($1, 'A chat') RETURNING id`,
        [USER_A],
      );
      conversationA = rows[0].id;
      await as(
        db,
        asService,
        `INSERT INTO public.chat_messages (conversation_id, role, content) VALUES
           ($1, 'user', 'A question'), ($1, 'assistant', 'A answer')`,
        [conversationA],
      );
    });

    it('user can read messages in their own conversation', async () => {
      const { rows } = await as<{ content: string }>(
        db,
        asA,
        'SELECT content FROM public.chat_messages WHERE conversation_id = $1 ORDER BY content',
        [conversationA],
      );
      expect(rows.map((r) => r.content)).toEqual(['A answer', 'A question']);
    });

    it('user cannot insert a message into their own conversation', async () => {
      await expect(
        as(
          db,
          asA,
          `INSERT INTO public.chat_messages (conversation_id, role, content) VALUES ($1, 'assistant', 'forged')`,
          [conversationA],
        ),
      ).rejects.toThrow(/permission denied/);
    });

    it('user cannot update or delete messages in their own conversation', async () => {
      await expect(
        as(db, asA, `UPDATE public.chat_messages SET content = 'edited' WHERE conversation_id = $1`, [
          conversationA,
        ]),
      ).rejects.toThrow(/permission denied/);
      await expect(
        as(db, asA, 'DELETE FROM public.chat_messages WHERE conversation_id = $1', [conversationA]),
      ).rejects.toThrow(/permission denied/);
      expect(
        await count(db, 'SELECT 1 FROM public.chat_messages WHERE conversation_id = $1', [conversationA]),
      ).toBe(2);
    });

    it('deleting a conversation removes its messages', async () => {
      const res = await as(db, asA, 'DELETE FROM public.conversations WHERE id = $1', [conversationA]);
      expect(res.affectedRows).toBe(1);
      expect(
        await count(db, 'SELECT 1 FROM public.chat_messages WHERE conversation_id = $1', [conversationA]),
      ).toBe(0);
    });
  });

  describe('diseases are read-only reference data', () => {
    it('authenticated users can read', async () => {
      const { rows } = await as(db, asA, 'SELECT id FROM public.diseases');
      expect(rows.length).toBeGreaterThanOrEqual(5);
    });

    it('authenticated users cannot insert', async () => {
      await expect(
        as(db, asA, `INSERT INTO public.diseases (common_name, symptoms) VALUES ('fake', 'fake')`),
      ).rejects.toThrow(DENIED);
    });

    it('authenticated users cannot update or delete', async () => {
      await expectNoEffect(as(db, asA, `UPDATE public.diseases SET verified = false`));
      await expectNoEffect(as(db, asA, `DELETE FROM public.diseases`));
      expect(await count(db, 'SELECT 1 FROM public.diseases WHERE verified = false')).toBe(0);
    });
  });

  describe('private plant-images storage', () => {
    beforeEach(async () => {
      await db.query('UPDATE public.profiles SET ai_consent_at = now() WHERE id = $1', [USER_A]);
    });

    it('requires current consent for writes to the user’s own scan folder', async () => {
      const name = `${USER_A}/consent-check.jpg`;
      const insert = () => as(
        db, asA, `INSERT INTO storage.objects (bucket_id, name, owner) VALUES ('plant-images', $1, $2)`,
        [name, USER_A],
      );
      await db.query('UPDATE public.profiles SET ai_consent_at = NULL WHERE id = $1', [USER_A]);
      await expect(insert()).rejects.toThrow(DENIED);
      await db.query('UPDATE public.profiles SET ai_consent_at = now() WHERE id = $1', [USER_A]);
      await insert();
      await db.query('UPDATE public.profiles SET ai_consent_at = NULL WHERE id = $1', [USER_A]);
      await expect(
        as(db, asA, 'UPDATE storage.objects SET name = $1 WHERE name = $2', [
          `${USER_A}/renamed.jpg`, name,
        ]),
      ).rejects.toThrow(DENIED);
      await as(db, asA, 'DELETE FROM storage.objects WHERE name = $1', [name]);
    });

    it('user A cannot list or read user B objects', async () => {
      const { rows } = await as(db, asA, `SELECT name FROM storage.objects`);
      expect(rows).toEqual([]);
    });

    it('user A cannot upload into user B folder', async () => {
      await expect(
        as(db, asA, `INSERT INTO storage.objects (bucket_id, name, owner) VALUES ('plant-images', $1, $2)`, [
          `${USER_B}/evil.jpg`,
          USER_A,
        ]),
      ).rejects.toThrow(DENIED);
    });

    it('user A cannot upload to the bucket root', async () => {
      await expect(
        as(db, asA, `INSERT INTO storage.objects (bucket_id, name, owner) VALUES ('plant-images', 'root.jpg', $1)`, [
          USER_A,
        ]),
      ).rejects.toThrow(DENIED);
    });

    it('user A can upload into and read their own folder', async () => {
      const name = `${USER_A}/1700000001_scan.jpg`;
      await as(db, asA, `INSERT INTO storage.objects (bucket_id, name, owner) VALUES ('plant-images', $1, $2)`, [
        name,
        USER_A,
      ]);
      const { rows } = await as(db, asA, `SELECT name FROM storage.objects`);
      expect(rows).toEqual([{ name }]);
    });

    it('user A cannot update or delete user B objects', async () => {
      const upd = await as(db, asA, `UPDATE storage.objects SET name = 'moved' WHERE name = $1`, [
        fx.objectPathB,
      ]);
      const del = await as(db, asA, `DELETE FROM storage.objects WHERE name = $1`, [fx.objectPathB]);
      expect(upd.affectedRows).toBe(0);
      expect(del.affectedRows).toBe(0);
      expect(await count(db, `SELECT 1 FROM storage.objects WHERE name = $1`, [fx.objectPathB])).toBe(1);
    });

    it('anon cannot read any objects', async () => {
      const { rows } = await as(db, asAnon, `SELECT name FROM storage.objects`);
      expect(rows).toEqual([]);
    });
  });

  describe('per-user photo storage limit', () => {
    const LIMIT = 200 * 1024 * 1024;
    const upload = (bucket: string, file: string, size = 1) =>
      as(
        db,
        asA,
        `INSERT INTO storage.objects (bucket_id, name, owner, metadata)
         VALUES ($1, $2, $3, jsonb_build_object('size', $4::bigint))`,
        [bucket, `${USER_A}/${file}`, USER_A, size],
      );
    const store = (userId: string, file: string, size: number) =>
      as(
        db, asService,
        `INSERT INTO storage.objects (bucket_id, name, owner, metadata)
         VALUES ('plant-images', $1, $2, jsonb_build_object('size', $3::bigint))`,
        [`${userId}/${file}`, userId, size],
      );

    beforeEach(async () => {
      await db.query('UPDATE public.profiles SET ai_consent_at = now() WHERE id = $1', [USER_A]);
    });

    // The database is shared by the whole suite, so leave no files behind.
    afterEach(async () => {
      await db.query(
        `DELETE FROM storage.objects WHERE name LIKE '%/huge.jpg' OR name LIKE $1`,
        [`${USER_A}/%`],
      );
    });

    it('allows an upload that lands exactly on the limit, whatever other users store', async () => {
      await store(USER_B, 'huge.jpg', LIMIT * 2);
      await store(USER_A, 'most.jpg', LIMIT - 1);
      await upload('plant-images', 'last.jpg', 1);
    });

    it('rejects an incoming file that would exceed the limit in either bucket', async () => {
      await store(USER_A, 'almost-full.jpg', LIMIT - 1);
      await expect(upload('plant-images', 'too-large.jpg', 2)).rejects.toThrow(DENIED);
      await expect(upload('avatars', 'also-too-large.jpg', 2)).rejects.toThrow(DENIED);
    });

    it('counts an overwrite once and allows a smaller replacement', async () => {
      await store(USER_A, 'replace.jpg', 10);
      await as(
        db,
        asA,
        `UPDATE storage.objects SET metadata = '{"size": 20}' WHERE name = $1`,
        [`${USER_A}/replace.jpg`],
      );
      await as(
        db,
        asA,
        `UPDATE storage.objects SET metadata = '{"size": 1}' WHERE name = $1`,
        [`${USER_A}/replace.jpg`],
      );
    });

    it('rejects an overwrite whose replacement size would exceed the limit', async () => {
      await store(USER_A, 'replace.jpg', 10);
      await expect(
        as(
          db,
          asA,
          `UPDATE storage.objects SET metadata = jsonb_build_object('size', $2::bigint) WHERE name = $1`,
          [`${USER_A}/replace.jpg`, LIMIT + 1],
        ),
      ).rejects.toThrow(DENIED);
    });

    it('allows uploads again after photos are deleted', async () => {
      await store(USER_A, 'full.jpg', LIMIT);
      await as(db, asA, 'DELETE FROM storage.objects WHERE name = $1', [`${USER_A}/full.jpg`]);
      await upload('plant-images', 'next.jpg');
    });
  });

  describe('private avatars storage', () => {
    it('creates the avatars bucket as private', async () => {
      const { rows } = await db.query<{ public: boolean; allowed_mime_types: string[] }>(
        `SELECT public, allowed_mime_types FROM storage.buckets WHERE id = 'avatars'`,
      );
      expect(rows).toEqual([{ public: false, allowed_mime_types: ['image/jpeg'] }]);
    });

    it('lets user A upload and read an avatar in their own folder', async () => {
      const name = `${USER_A}/1700000002_avatar.jpg`;
      await as(db, asA, `INSERT INTO storage.objects (bucket_id, name, owner) VALUES ('avatars', $1, $2)`, [
        name,
        USER_A,
      ]);
      const { rows } = await as(
        db,
        asA,
        `SELECT name FROM storage.objects WHERE bucket_id = 'avatars' AND name = $1`,
        [name],
      );
      expect(rows).toEqual([{ name }]);
    });

    it('does not let user A upload into another folder or the bucket root', async () => {
      await expect(
        as(db, asA, `INSERT INTO storage.objects (bucket_id, name, owner) VALUES ('avatars', $1, $2)`, [
          `${USER_B}/evil.jpg`,
          USER_A,
        ]),
      ).rejects.toThrow(DENIED);
      await expect(
        as(
          db,
          asA,
          `INSERT INTO storage.objects (bucket_id, name, owner) VALUES ('avatars', 'root.jpg', $1)`,
          [USER_A],
        ),
      ).rejects.toThrow(DENIED);
    });

    it('does not let user A read user B avatars', async () => {
      const name = `${USER_B}/avatar.jpg`;
      await as(
        db,
        asService,
        `INSERT INTO storage.objects (bucket_id, name, owner) VALUES ('avatars', $1, $2)`,
        [name, USER_B],
      );
      const { rows } = await as(
        db,
        asA,
        `SELECT name FROM storage.objects WHERE bucket_id = 'avatars' AND name = $1`,
        [name],
      );
      expect(rows).toEqual([]);
    });
  });

  describe('SECURITY DEFINER helpers are only callable by service_role', () => {
    const calls: [string, () => string, () => unknown[]][] = [
      [
        'check_and_increment_usage',
        () => `SELECT * FROM public.check_and_increment_usage($1, 'analyze_plant', 1000, 60)`,
        () => [USER_B],
      ],
      ['delete_scan_cascade', () => 'SELECT public.delete_scan_cascade($1, $2)', () => [fx.scanB, USER_B]],
      ['delete_user_account', () => 'SELECT public.delete_user_account($1)', () => [USER_B]],
    ];

    it.each(calls)('authenticated user cannot call %s', async (_name, sql, params) => {
      await expect(as(db, asA, sql(), params())).rejects.toThrow(/permission denied/);
    });

    it.each(calls)('anon cannot call %s', async (_name, sql, params) => {
      await expect(as(db, asAnon, sql(), params())).rejects.toThrow(/permission denied/);
    });

    it('user B data still exists after the attempted calls', async () => {
      expect(await count(db, 'SELECT 1 FROM auth.users WHERE id = $1', [USER_B])).toBe(1);
      expect(await count(db, `SELECT 1 FROM public.scans WHERE id = $1 AND status = 'completed'`, [fx.scanB])).toBe(1);
    });
  });

  describe('check_and_increment_usage', () => {
    it('allows up to the limit then blocks within the same window', async () => {
      const results: boolean[] = [];
      for (let i = 0; i < 4; i++) {
        const { rows } = await as<{ allowed: boolean; current_count: number }>(
          db,
          asService,
          `SELECT * FROM public.check_and_increment_usage($1, 'agricultural_assistant', 3, 60)`,
          [USER_A],
        );
        results.push(rows[0].allowed);
      }
      expect(results).toEqual([true, true, true, false]);
    });

    it('keeps one counter row per user/action/window', async () => {
      const { rows } = await db.query<{ request_count: number }>(
        `SELECT request_count FROM public.usage_limits WHERE user_id = $1 AND action = 'agricultural_assistant'`,
        [USER_A],
      );
      expect(rows).toEqual([{ request_count: 4 }]);
    });

    it('counts concurrent calls without losing increments', async () => {
      const n = 10;
      await Promise.all(
        Array.from({ length: n }, () =>
          as(db, asService, `SELECT * FROM public.check_and_increment_usage($1, 'delete_scan', 100, 60)`, [
            USER_A,
          ]),
        ),
      );
      const { rows } = await db.query<{ request_count: number }>(
        `SELECT request_count FROM public.usage_limits WHERE user_id = $1 AND action = 'delete_scan'`,
        [USER_A],
      );
      expect(rows).toEqual([{ request_count: n }]);
    });

    it('rejects invalid limits and windows', async () => {
      await expect(
        as(db, asService, `SELECT * FROM public.check_and_increment_usage($1, 'delete_scan', 10, 0)`, [USER_A]),
      ).rejects.toThrow(/window/i);
      await expect(
        as(db, asService, `SELECT * FROM public.check_and_increment_usage($1, 'delete_scan', 0, 60)`, [USER_A]),
      ).rejects.toThrow(/limit/i);
    });
  });

  describe('deletion helpers (service_role)', () => {
    it('delete_scan_cascade refuses a scan the user does not own', async () => {
      const { rows } = await as<{ delete_scan_cascade: boolean }>(
        db,
        asService,
        'SELECT public.delete_scan_cascade($1, $2)',
        [fx.scanB, USER_A],
      );
      expect(rows[0].delete_scan_cascade).toBe(false);
      expect(await count(db, 'SELECT 1 FROM public.scan_results WHERE scan_id = $1', [fx.scanB])).toBe(1);
    });

    it('delete_scan_cascade soft-deletes the owner scan and removes its result', async () => {
      await db.query('UPDATE public.scans SET extra_paths = $2 WHERE id = $1', [fx.scanA, [`${USER_A}/2.jpg`]]);
      const { rows } = await as<{ delete_scan_cascade: boolean }>(
        db,
        asService,
        'SELECT public.delete_scan_cascade($1, $2)',
        [fx.scanA, USER_A],
      );
      expect(rows[0].delete_scan_cascade).toBe(true);
      const scan = await db.query<{ status: string; storage_path: string; extra_paths: string[] }>(
        'SELECT status, storage_path, extra_paths FROM public.scans WHERE id = $1',
        [fx.scanA],
      );
      expect(scan.rows[0]).toEqual({
        status: 'deleted',
        storage_path: `redacted/${fx.scanA}`,
        extra_paths: [],
      });
      expect(await count(db, 'SELECT 1 FROM public.scan_results WHERE scan_id = $1', [fx.scanA])).toBe(0);
    });

    it('delete_user_account removes only that user data', async () => {
      await as(db, asService, 'SELECT public.delete_user_account($1)', [USER_B]);
      for (const table of ['plants', 'scans', 'conversations', 'reminders', 'feedback', 'usage_limits']) {
        expect(await count(db, `SELECT 1 FROM public.${table} WHERE user_id = $1`, [USER_B])).toBe(0);
      }
      expect(await count(db, 'SELECT 1 FROM public.chat_messages WHERE conversation_id = $1', [fx.conversationB])).toBe(0);
      expect(await count(db, 'SELECT 1 FROM public.profiles WHERE id = $1', [USER_A])).toBe(1);
      expect(await count(db, 'SELECT 1 FROM public.plants WHERE user_id = $1', [USER_A])).toBe(0);
      expect(await count(db, 'SELECT 1 FROM public.scans WHERE user_id = $1', [USER_A])).toBe(1);
    });
  });
});
