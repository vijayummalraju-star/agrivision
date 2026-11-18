/// <reference types="node" />
/**
 * Live RLS / storage / Edge Function checks against a LOCAL Supabase stack.
 * Run with `npm run test:integration` (add `-- --functions` for Edge Functions).
 * Skipped entirely unless the runner provides INTEGRATION_* env vars.
 */
import { randomUUID } from 'node:crypto';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const URL_ = process.env.INTEGRATION_SUPABASE_URL ?? '';
const ANON = process.env.INTEGRATION_ANON_KEY ?? '';
const SERVICE = process.env.INTEGRATION_SERVICE_ROLE_KEY ?? '';
const WITH_FUNCTIONS = process.env.INTEGRATION_FUNCTIONS === '1';
const BUCKET = 'plant-images';

const enabled = Boolean(URL_ && ANON && SERVICE);
const describeLive = enabled ? describe : describe.skip;
const describeFunctions = enabled && WITH_FUNCTIONS ? describe : describe.skip;

const noSession = { auth: { persistSession: false, autoRefreshToken: false } } as const;
const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0xff, 0xd9]);

interface TestUser {
  id: string;
  email: string;
  client: SupabaseClient;
  accessToken: string;
}

const admin = enabled ? createClient(URL_, SERVICE, noSession) : (null as unknown as SupabaseClient);
const created: string[] = [];

async function createUser(label: string): Promise<TestUser> {
  const email = `it-${label}-${randomUUID()}@example.test`;
  const password = `pw-${randomUUID()}`;
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { display_name: `IT ${label}` },
  });
  if (error || !data.user) throw error ?? new Error('createUser failed');
  created.push(data.user.id);

  const client = createClient(URL_, ANON, noSession);
  const { data: session, error: signInErr } = await client.auth.signInWithPassword({ email, password });
  if (signInErr || !session.session) throw signInErr ?? new Error('sign-in failed');
  return { id: data.user.id, email, client, accessToken: session.session.access_token };
}

async function cleanupUser(id: string) {
  const { data } = await admin.storage.from(BUCKET).list(id, { limit: 1000 });
  if (data?.length) await admin.storage.from(BUCKET).remove(data.map((o) => `${id}/${o.name}`));
  await admin.rpc('delete_user_account', { p_user_id: id });
  await admin.auth.admin.deleteUser(id);
}

async function uploadAs(user: TestUser, name = `${Date.now()}_scan.jpg`) {
  const path = `${user.id}/${name}`;
  const { error } = await user.client.storage
    .from(BUCKET)
    .upload(path, JPEG, { contentType: 'image/jpeg', upsert: false });
  if (error) throw error;
  return path;
}

async function adminScan(userId: string, storagePath: string, status = 'completed') {
  const { data, error } = await admin
    .from('scans')
    .insert({ user_id: userId, storage_path: storagePath, status, mime_type: 'image/jpeg' })
    .select('id')
    .single();
  if (error) throw error;
  return data.id as string;
}

afterAll(async () => {
  if (!enabled) return;
  for (const id of created) await cleanupUser(id);
});

describeLive('live local Supabase: RLS + storage', () => {
  let A: TestUser;
  let B: TestUser;
  const b: Record<string, string> = {};

  beforeAll(async () => {
    A = await createUser('a');
    B = await createUser('b');

    const one = async (table: string, row: Record<string, unknown>) => {
      const { data, error } = await B.client.from(table).insert(row).select('id').single();
      if (error) throw new Error(`${table}: ${error.message}`);
      return data.id as string;
    };
    b.plant = await one('plants', { user_id: B.id, name: 'B tomato' });
    b.conversation = await one('conversations', { user_id: B.id, title: 'B chat' });
    b.message = await one('chat_messages', {
      conversation_id: b.conversation,
      role: 'user',
      content: 'B secret question',
    });
    b.reminder = await one('reminders', {
      user_id: B.id,
      plant_id: b.plant,
      title: 'Water',
      due_at: new Date(Date.now() + 86_400_000).toISOString(),
    });
    b.path = await uploadAs(B);
    b.scan = await adminScan(B.id, b.path);
    const { error: resErr } = await admin
      .from('scan_results')
      .insert({ scan_id: b.scan, payload: { plantName: 'B' } });
    if (resErr) throw resErr;
    b.feedback = await one('feedback', { user_id: B.id, scan_id: b.scan, rating: 4 });
    const { error: usageErr } = await admin.rpc('check_and_increment_usage', {
      p_user_id: B.id,
      p_action: 'analyze_plant',
      p_limit: 100,
      p_window_minutes: 60,
    });
    if (usageErr) throw usageErr;
  });

  it('created profiles via the auth trigger', async () => {
    const { data } = await A.client.from('profiles').select('id, display_name');
    expect(data).toEqual([{ id: A.id, display_name: 'IT a' }]);
  });

  const reads: [string, string, () => string][] = [
    ['profiles', 'id', () => B.id],
    ['plants', 'id', () => b.plant],
    ['scans', 'id', () => b.scan],
    ['scan_results', 'scan_id', () => b.scan],
    ['conversations', 'id', () => b.conversation],
    ['chat_messages', 'id', () => b.message],
    ['reminders', 'id', () => b.reminder],
    ['feedback', 'id', () => b.feedback],
    ['usage_limits', 'user_id', () => B.id],
  ];

  it.each(reads)('A cannot read B %s', async (table, col, id) => {
    const { data, error } = await A.client.from(table).select('*').eq(col, id());
    expect(error).toBeNull();
    expect(data).toEqual([]);
    const own = await B.client.from(table).select('*').eq(col, id());
    expect(own.data?.length).toBe(1);
  });

  const updates: [string, string, () => string, Record<string, unknown>][] = [
    ['profiles', 'id', () => B.id, { display_name: 'pwned' }],
    ['plants', 'id', () => b.plant, { name: 'pwned' }],
    ['scans', 'id', () => b.scan, { status: 'failed' }],
    ['scan_results', 'scan_id', () => b.scan, { payload: { forged: true } }],
    ['conversations', 'id', () => b.conversation, { title: 'pwned' }],
    ['chat_messages', 'id', () => b.message, { content: 'pwned' }],
    ['reminders', 'id', () => b.reminder, { title: 'pwned' }],
    ['feedback', 'id', () => b.feedback, { comment: 'pwned' }],
    ['usage_limits', 'user_id', () => B.id, { request_count: 0 }],
  ];

  it.each(updates)('A cannot update B %s', async (table, col, id, patch) => {
    const { data } = await A.client.from(table).update(patch).eq(col, id()).select();
    expect(data ?? []).toEqual([]);
    const { data: after } = await admin.from(table).select('*').eq(col, id());
    expect(JSON.stringify(after)).not.toContain('pwned');
    expect(JSON.stringify(after)).not.toContain('forged');
  });

  it.each(updates.map(([t, c, id]) => [t, c, id] as const))(
    'A cannot delete B %s',
    async (table, col, id) => {
      await A.client.from(table).delete().eq(col, id());
      const { data } = await admin.from(table).select('*').eq(col, id());
      expect(data?.length).toBe(1);
    },
  );

  it.each<[string, () => Record<string, unknown>]>([
    ['plants', () => ({ user_id: B.id, name: 'x' })],
    ['reminders', () => ({ user_id: B.id, title: 'x', due_at: new Date().toISOString() })],
    ['feedback', () => ({ user_id: B.id, rating: 1 })],
    ['conversations', () => ({ user_id: B.id })],
    ['chat_messages', () => ({ conversation_id: b.conversation, role: 'user', content: 'x' })],
    ['scans', () => ({ user_id: A.id, storage_path: `${A.id}/forged.jpg` })],
    ['scan_results', () => ({ scan_id: b.scan, payload: {} })],
    ['usage_limits', () => ({ user_id: A.id, action: 'analyze_plant', window_start: new Date().toISOString() })],
  ])('A insert into %s is rejected', async (table, row) => {
    const { error } = await A.client.from(table).insert(row());
    expect(error).not.toBeNull();
  });

  it('diseases are readable but not writable', async () => {
    const { data } = await A.client.from('diseases').select('id');
    expect(data?.length).toBeGreaterThanOrEqual(5);
    const ins = await A.client.from('diseases').insert({ common_name: 'fake', symptoms: 'fake' });
    expect(ins.error).not.toBeNull();
    const upd = await A.client.from('diseases').update({ verified: false }).not('id', 'is', null).select();
    expect(upd.data ?? []).toEqual([]);
  });

  it('A cannot call SECURITY DEFINER helpers', async () => {
    const calls = [
      A.client.rpc('delete_user_account', { p_user_id: B.id }),
      A.client.rpc('delete_scan_cascade', { p_scan_id: b.scan, p_user_id: B.id }),
      A.client.rpc('check_and_increment_usage', {
        p_user_id: B.id,
        p_action: 'analyze_plant',
        p_limit: 1,
        p_window_minutes: 60,
      }),
    ];
    for (const res of await Promise.all(calls)) expect(res.error).not.toBeNull();
    const { data } = await admin.auth.admin.getUserById(B.id);
    expect(data.user?.id).toBe(B.id);
  });

  describe('private plant-images bucket', () => {
    it('A cannot download, list, overwrite or delete B objects', async () => {
      const dl = await A.client.storage.from(BUCKET).download(b.path);
      expect(dl.error).not.toBeNull();

      const list = await A.client.storage.from(BUCKET).list(B.id);
      expect(list.data ?? []).toEqual([]);

      const up = await A.client.storage
        .from(BUCKET)
        .upload(`${B.id}/evil.jpg`, JPEG, { contentType: 'image/jpeg' });
      expect(up.error).not.toBeNull();

      await A.client.storage.from(BUCKET).remove([b.path]);
      const still = await admin.storage.from(BUCKET).download(b.path);
      expect(still.error).toBeNull();
    });

    it('A cannot create a signed URL for B object', async () => {
      const { data, error } = await A.client.storage.from(BUCKET).createSignedUrl(b.path, 60);
      expect(data?.signedUrl ?? null).toBeNull();
      expect(error).not.toBeNull();
    });

    it('bucket is not public', async () => {
      const res = await fetch(`${URL_}/storage/v1/object/public/${BUCKET}/${b.path}`);
      expect(res.ok).toBe(false);
      await res.body?.cancel();
    });

    it('A can upload to and read their own folder', async () => {
      const path = await uploadAs(A);
      const { error } = await A.client.storage.from(BUCKET).download(path);
      expect(error).toBeNull();
    });
  });

  describe('check_and_increment_usage', () => {
    it('blocks after the limit', async () => {
      const allowed: boolean[] = [];
      for (let i = 0; i < 4; i++) {
        const { data, error } = await admin.rpc('check_and_increment_usage', {
          p_user_id: A.id,
          p_action: 'agricultural_assistant',
          p_limit: 3,
          p_window_minutes: 60,
        });
        expect(error).toBeNull();
        allowed.push(data[0].allowed);
      }
      expect(allowed).toEqual([true, true, true, false]);
    });

    it('is atomic under concurrent requests', async () => {
      const n = 25;
      const results = await Promise.all(
        Array.from({ length: n }, () =>
          admin.rpc('check_and_increment_usage', {
            p_user_id: A.id,
            p_action: 'delete_scan',
            p_limit: 1000,
            p_window_minutes: 60,
          }),
        ),
      );
      expect(results.every((r) => r.error === null)).toBe(true);
      const counts = results.map((r) => r.data[0].current_count as number).sort((x, y) => x - y);
      expect(counts).toEqual(Array.from({ length: n }, (_, i) => i + 1));
    });
  });
});

describeFunctions('live local Edge Functions', () => {
  let A: TestUser;
  let B: TestUser;

  const call = (fn: string, token: string | null, body: unknown, raw = false) =>
    fetch(`${URL_}/functions/v1/${fn}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: ANON,
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: raw ? String(body) : JSON.stringify(body),
    }).then(async (res) => ({ status: res.status, headers: res.headers, body: await res.json().catch(() => null) }));

  beforeAll(async () => {
    A = await createUser('fa');
    B = await createUser('fb');
  });

  it('rejects requests without a JWT', async () => {
    const res = await call('analyze-plant', null, { storagePath: `${A.id}/x.jpg` });
    expect(res.status).toBe(401);
  });

  it('rejects invalid JSON and invalid input', async () => {
    const bad = await call('analyze-plant', A.accessToken, '{oops', true);
    expect([bad.status, bad.body?.code]).toEqual([400, 'INVALID_JSON']);
    const invalid = await call('analyze-plant', A.accessToken, { storagePath: 1 });
    expect([invalid.status, invalid.body?.code]).toEqual([400, 'INVALID_REQUEST']);
  });

  it('rejects another user storage path', async () => {
    const pathB = await uploadAs(B);
    const res = await call('analyze-plant', A.accessToken, { storagePath: pathB });
    expect([res.status, res.body?.code]).toEqual([403, 'FORBIDDEN_PATH']);
  });

  it('fails safely when no AI provider key is configured', async () => {
    const path = await uploadAs(A);
    const res = await call('analyze-plant', A.accessToken, { storagePath: path });
    expect([res.status, res.body?.code]).toEqual([503, 'AI_PROVIDER_NOT_CONFIGURED']);
    expect(res.body?.analysis).toBeUndefined();
    const { data } = await admin
      .from('scans')
      .select('id, status, error_message')
      .eq('user_id', A.id)
      .eq('storage_path', path)
      .single();
    expect(data).toMatchObject({ status: 'failed', error_message: 'AI_PROVIDER_NOT_CONFIGURED' });
    const { data: results } = await admin.from('scan_results').select('id').eq('scan_id', data?.id);
    expect(results ?? []).toEqual([]);
  });

  it('returns the stored result for a repeated request (idempotent)', async () => {
    const path = await uploadAs(A);
    const scanId = await adminScan(A.id, path);
    const payload = {
      schemaVersion: '1.0',
      plantName: 'Tomato',
      assessmentStatus: 'healthy',
      issues: [],
      educationalNotes: 'Stored by test.',
      careSuggestions: [],
      disclaimer: 'Educational information only.',
      sourcesSuggested: [],
    };
    await admin.from('scan_results').insert({ scan_id: scanId, payload, model_provider: 'test', model_name: 'fixture' });
    for (const body of [{ storagePath: path }, { storagePath: path, scanId }]) {
      const res = await call('analyze-plant', A.accessToken, body);
      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ scanId, analysis: payload, cached: true });
    }
  });

  it('rejects a scanId owned by another user', async () => {
    const pathB = await uploadAs(B);
    const scanB = await adminScan(B.id, pathB);
    const res = await call('analyze-plant', A.accessToken, { storagePath: `${A.id}/x.jpg`, scanId: scanB });
    expect([res.status, res.body?.code]).toEqual([404, 'SCAN_NOT_FOUND']);
  });

  it('delete-scan removes the image via Storage API and refuses other users', async () => {
    const path = await uploadAs(A);
    const scanId = await adminScan(A.id, path);
    const denied = await call('delete-scan', B.accessToken, { scanId });
    expect([denied.status, denied.body?.code]).toEqual([404, 'SCAN_NOT_FOUND']);

    const ok = await call('delete-scan', A.accessToken, { scanId });
    expect(ok.status).toBe(200);
    const { data } = await admin.from('scans').select('status').eq('id', scanId).single();
    expect(data?.status).toBe('deleted');
    const dl = await admin.storage.from(BUCKET).download(path);
    expect(dl.error).not.toBeNull();
  });

  it('enforces the analyze_plant rate limit', async () => {
    const C = await createUser('fc');
    for (let i = 0; i < 30; i++) {
      await admin.rpc('check_and_increment_usage', {
        p_user_id: C.id,
        p_action: 'analyze_plant',
        p_limit: 1000,
        p_window_minutes: 60,
      });
    }
    const res = await call('analyze-plant', C.accessToken, { storagePath: `${C.id}/x.jpg` });
    expect([res.status, res.body?.code]).toEqual([429, 'RATE_LIMITED']);
    expect(res.headers.get('retry-after')).toBeTruthy();
  });

  it('delete-account removes images, data and the auth user', async () => {
    const D = await createUser('fd');
    await uploadAs(D);
    await D.client.from('plants').insert({ user_id: D.id, name: 'D plant' });
    const res = await call('delete-account', D.accessToken, { confirm: true });
    expect(res.status).toBe(200);
    const { data: files } = await admin.storage.from(BUCKET).list(D.id);
    expect(files ?? []).toEqual([]);
    const { data: plants } = await admin.from('plants').select('id').eq('user_id', D.id);
    expect(plants ?? []).toEqual([]);
    const { data: user } = await admin.auth.admin.getUserById(D.id);
    expect(user.user).toBeNull();
  });
});

if (!enabled) {
  it('integration tests skipped (run `npm run test:integration` with a local stack)', () => {
    expect(enabled).toBe(false);
  });
}
