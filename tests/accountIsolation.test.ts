import type { Session } from '@supabase/supabase-js';
import { enqueueOfflineScan, clearOfflineQueue, getOfflineQueue } from '@/src/services/offline';
import { useAuthStore } from '@/src/store/authStore';
import { useOfflineStore } from '@/src/store/offlineStore';
import type { Profile } from '@/src/types/database';

const auth = useAuthStore.getState();
const drafts = useOfflineStore.getState();
const session = (id: string) => ({ user: { id } }) as Session;

afterEach(async () => {
  auth.reset();
  drafts.reset();
  await clearOfflineQueue();
});

it('clears the profile on account change and ignores an old account response', () => {
  auth.setSession(session('a'));
  const profile = { id: 'a', ai_consent_at: '2026-01-01T00:00:00Z' } as Profile;
  auth.setProfile(profile);
  expect(useAuthStore.getState().profile).toEqual(profile);

  auth.setSession(session('b'));
  expect(useAuthStore.getState().profile).toBeNull();
  auth.setProfile(profile);
  expect(useAuthStore.getState().profile).toBeNull();
});

it('does not restore an old draft queue or let a different account discard its drafts', async () => {
  auth.setSession(session('a'));
  const draft = await enqueueOfflineScan({ userId: 'a', localUri: 'file:///draft.jpg' });
  await drafts.refreshQueue('a');
  expect(useOfflineStore.getState().queue).toEqual([draft]);

  const pending = drafts.refreshQueue('a');
  auth.setSession(session('b'));
  drafts.reset();
  await pending;
  expect(useOfflineStore.getState().queue).toEqual([]);
  await drafts.removeItem(draft);
  expect(await getOfflineQueue('a')).toEqual([draft]);
});
