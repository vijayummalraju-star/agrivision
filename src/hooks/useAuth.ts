import { useCallback, useEffect } from 'react';
import { router } from 'expo-router';
import {
  deleteAccount as deleteAccountRequest,
  fetchProfile,
  getSession,
  onAuthStateChange,
  signInWithEmail,
  signOut,
  signUpWithEmail,
  upsertProfile,
} from '@/src/services/auth';
import { useAuthStore } from '@/src/store/authStore';

export function useAuth() {
  const { session, user, profile, initialized, setSession, setProfile, setInitialized, reset } =
    useAuthStore();

  useEffect(() => {
    let cancelled = false;

    const bootstrap = async () => {
      const current = await getSession();
      if (cancelled) return;
      setSession(current);
      if (current?.user) {
        const p = await fetchProfile(current.user.id);
        if (!cancelled) setProfile(p);
      }
      setInitialized(true);
    };

    void bootstrap();

    const sub = onAuthStateChange(async (_event, next) => {
      setSession(next);
      if (next?.user) {
        const p = await fetchProfile(next.user.id);
        setProfile(p);
      } else {
        setProfile(null);
        reset();
      }
    });

    return () => {
      cancelled = true;
      sub.unsubscribe();
    };
  }, [reset, setInitialized, setProfile, setSession]);

  const login = useCallback(async (email: string, password: string) => {
    await signInWithEmail(email, password);
  }, []);

  const register = useCallback(async (email: string, password: string, displayName: string) => {
    const { user: created } = await signUpWithEmail(email, password, displayName);
    if (created) await upsertProfile(created, displayName);
  }, []);

  const logout = useCallback(async () => {
    await signOut();
    reset();
    router.replace('/(auth)/login');
  }, [reset]);

  const deleteAccount = useCallback(async () => {
    await deleteAccountRequest();
    reset();
    router.replace('/(auth)/login');
  }, [reset]);

  return {
    session,
    user,
    profile,
    initialized,
    isAuthenticated: Boolean(session?.user),
    login,
    register,
    logout,
    deleteAccount,
  };
}