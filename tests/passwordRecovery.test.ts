import type { Session } from '@supabase/supabase-js';
import { changePassword, updateRecoveryPassword } from '@/src/services/auth';
import { supabase } from '@/src/services/supabase';
import { useAuthStore } from '@/src/store/authStore';

function session(id: string, token: string): Session {
  return { user: { id }, access_token: token } as Session;
}

describe('password update authorization', () => {
  beforeEach(() => useAuthStore.getState().reset());
  afterEach(() => jest.restoreAllMocks());

  it('requires verified recovery even when already signed in', async () => {
    const request = jest.spyOn(global, 'fetch');
    useAuthStore.getState().setSession(session('a', 'ordinary'), 'SIGNED_IN');

    await expect(updateRecoveryPassword('new password')).rejects.toThrow('errors.linkInvalid');
    expect(request).not.toHaveBeenCalled();
  });

  it('does not carry verified recovery into a different session', async () => {
    const request = jest.spyOn(global, 'fetch');
    const store = useAuthStore.getState();
    store.setSession(session('a', 'recovery'), 'PASSWORD_RECOVERY');
    expect(useAuthStore.getState().passwordRecovery).toBe(true);

    store.setSession(session('a', 'ordinary'), 'SIGNED_IN');
    await expect(updateRecoveryPassword('new password')).rejects.toThrow('errors.linkInvalid');
    expect(request).not.toHaveBeenCalled();
  });

  it('pins password recovery to its verified token and does not consume a later session', async () => {
    const store = useAuthStore.getState();
    store.setSession(session('a', 'recovery-a'), 'PASSWORD_RECOVERY');
    const request = jest.spyOn(global, 'fetch').mockImplementation(async () => {
      store.setSession(session('b', 'recovery-b'), 'PASSWORD_RECOVERY');
      return { ok: true } as Response;
    });

    await updateRecoveryPassword('new password');
    expect(request).toHaveBeenCalledWith(
      expect.stringContaining('/auth/v1/user'),
      expect.objectContaining({ headers: expect.objectContaining({ Authorization: 'Bearer recovery-a' }) }),
    );
    expect(useAuthStore.getState().passwordRecovery).toBe(true);
  });

  it('consumes a completed recovery session', async () => {
    const store = useAuthStore.getState();
    store.setSession(session('a', 'recovery'), 'PASSWORD_RECOVERY');
    const request = jest.spyOn(global, 'fetch').mockResolvedValue({ ok: true } as Response);
    await updateRecoveryPassword('new password');
    expect(useAuthStore.getState().passwordRecovery).toBe(false);
    await expect(updateRecoveryPassword('different password')).rejects.toThrow('errors.linkInvalid');
    expect(request).toHaveBeenCalledTimes(1);
  });

  it('uses the freshly authenticated session for the settings password update', async () => {
    const old = session('a', 'old');
    const fresh = session('a', 'fresh');
    useAuthStore.getState().setSession(old, 'SIGNED_IN');
    const signIn = jest.spyOn(supabase.auth, 'signInWithPassword').mockResolvedValue({
      data: { user: fresh.user, session: fresh },
      error: null,
    });
    const request = jest.spyOn(global, 'fetch').mockResolvedValue({ ok: true } as Response);

    await changePassword('person@example.test', 'current password', 'new password');
    expect(signIn).toHaveBeenCalledWith({ email: 'person@example.test', password: 'current password' });
    expect(request).toHaveBeenCalledWith(expect.stringContaining('/auth/v1/user'), expect.objectContaining({
      headers: expect.objectContaining({ Authorization: 'Bearer fresh' }),
      body: JSON.stringify({ password: 'new password', current_password: 'current password' }),
    }));
  });
});
