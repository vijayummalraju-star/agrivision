import { useCallback, useEffect } from 'react';
import {
  deleteAccount as deleteAccountRequest,
  fetchProfile,
  getSession,
  onAuthStateChange,
  requestEmailChange,
  signInWithEmail,
  signInWithGoogle as signInWithGoogleRequest,
  signOut,
  signUpWithEmail,
  updateProfile,
  type EditableProfileFields,
} from '@/src/services/auth';
import { clearLegacyScanCache, clearUserCache } from '@/src/services/cache';
import { deleteLocalImage } from '@/src/services/image';
import { cancelAllReminders } from '@/src/services/notifications';
import { clearOfflineQueue } from '@/src/services/offline';
import { queryClient } from '@/src/services/queryClient';
import { useAuthStore } from '@/src/store/authStore';
import { useOfflineStore } from '@/src/store/offlineStore';
import { useScanSessionStore } from '@/src/store/scanSessionStore';
import { useSettingsStore } from '@/src/store/settingsStore';

/**
 * Removes everything on this device that belongs to the signed-in account:
 * cached server data, unsent offline photos, cached summaries, scheduled
 * reminders and the scan in progress.
 */
export async function clearLocalUserData(userId?: string | null): Promise<void> {
  queryClient.clear();
  useScanSessionStore.getState().clear();
  useOfflineStore.getState().reset();
  try {
    const drafts = await clearOfflineQueue(userId ?? undefined);
    drafts.forEach((draft) => deleteLocalImage(draft.localUri));
  } catch {
    // Storage unavailable; nothing more can be done here.
  }
  await clearUserCache(userId);
  await cancelAllReminders();
}

/** Loads the profile outside the auth callback and keeps consent in sync. */
async function loadProfile(userId: string): Promise<void> {
  try {
    let profile = await fetchProfile(userId);
    if (useAuthStore.getState().user?.id !== userId) return;

    const settings = useSettingsStore.getState();
    const localConsent = settings.aiConsent[userId];
    if (profile?.ai_consent_at && !localConsent) {
      settings.setAiConsent(userId, profile.ai_consent_at);
    } else if (profile && !profile.ai_consent_at && localConsent) {
      // Consent was given while offline; record it on the server now.
      try {
        profile = await updateProfile(userId, { ai_consent_at: localConsent });
      } catch {
        // Tried again the next time the profile loads.
      }
    }
    if (useAuthStore.getState().user?.id === userId) {
      useAuthStore.getState().setProfile(profile);
    }
  } catch {
    // Offline or temporarily unavailable: screens fall back to the email.
  }
}

/**
 * Call once, in the root layout. Reads the saved session, then follows auth
 * changes with a single listener. The listener only does synchronous work:
 * calling Supabase from inside it can deadlock supabase-js, so follow-up
 * requests are deferred with setTimeout.
 */
export function useAuthBootstrap(): void {
  useEffect(() => {
    void clearLegacyScanCache();
    let active = true;
    let lastUserId: string | null = null;
    const store = useAuthStore.getState();

    const subscription = onAuthStateChange((event, session) => {
      if (!active) return;
      const previousUserId = lastUserId;
      const nextUserId = session?.user.id ?? null;
      lastUserId = nextUserId;
      if (event === 'PASSWORD_RECOVERY') {
        store.setPasswordRecovery(true);
      } else if (event === 'SIGNED_OUT' || event === 'SIGNED_IN') {
        store.setPasswordRecovery(false);
      }
      if (previousUserId && nextUserId && previousUserId !== nextUserId) {
        queryClient.clear();
        useScanSessionStore.getState().clear();
        useOfflineStore.getState().reset();
        void clearUserCache(previousUserId);
      }
      store.setSession(session);

      if (!nextUserId) {
        store.setProfile(null);
        if (event === 'SIGNED_OUT') {
          void clearLocalUserData(previousUserId);
        }
        return;
      }
      if (nextUserId !== previousUserId || !useAuthStore.getState().profile) {
        setTimeout(() => void loadProfile(nextUserId), 0);
      }
    });

    const bootstrap = async () => {
      try {
        const session = await getSession();
        if (!active) return;
        store.setSession(session);
        if (session?.user && lastUserId !== session.user.id) {
          lastUserId = session.user.id;
          void loadProfile(session.user.id);
        }
      } catch {
        // No readable session (offline with an expired token, or damaged
        // storage): continue signed out rather than hanging on the splash.
      } finally {
        if (active) store.setInitialized(true);
      }
    };
    void bootstrap();

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);
}

/**
 * Auth state and actions for screens. It reads the store only; the listener
 * lives in useAuthBootstrap. Navigation after sign-in or sign-out is done by
 * the route guard in app/_layout.tsx.
 */
export function useAuth() {
  const session = useAuthStore((s) => s.session);
  const user = useAuthStore((s) => s.user);
  const profile = useAuthStore((s) => s.profile);
  const initialized = useAuthStore((s) => s.initialized);

  const login = useCallback(async (email: string, password: string) => {
    await signInWithEmail(email.trim(), password);
  }, []);

  const signInWithGoogle = useCallback(async () => {
    await signInWithGoogleRequest();
  }, []);

  const changeEmail = useCallback(async (email: string) => {
    await requestEmailChange(email.trim());
  }, []);

  /** Returns true when the user must confirm their email before signing in. */
  const register = useCallback(async (email: string, password: string, displayName: string) => {
    const result = await signUpWithEmail(email.trim(), password, displayName.trim());
    return { needsConfirmation: !result.session };
  }, []);

  const logout = useCallback(async () => {
    // The SIGNED_OUT event clears local data (see useAuthBootstrap).
    await signOut();
  }, []);

  const deleteAccount = useCallback(async () => {
    const userId = useAuthStore.getState().user?.id;
    await deleteAccountRequest();
    if (userId) useSettingsStore.getState().clearAiConsent(userId);
  }, []);

  const saveProfile = useCallback(
    async (changes: Partial<EditableProfileFields>) => {
      const userId = useAuthStore.getState().user?.id;
      if (!userId) throw new Error('errors.sessionExpired');
      const updated = await updateProfile(userId, changes);
      useAuthStore.getState().setProfile(updated);
      return updated;
    },
    [],
  );

  return {
    session,
    user,
    profile,
    initialized,
    isAuthenticated: Boolean(session?.user),
    login,
    signInWithGoogle,
    changeEmail,
    register,
    logout,
    deleteAccount,
    saveProfile,
  };
}
