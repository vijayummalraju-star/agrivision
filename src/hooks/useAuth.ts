import { useCallback, useEffect, useRef } from 'react';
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
import { cleanUpReminderOwnership } from '@/src/services/notifications';
import { useNetwork } from '@/src/hooks/useNetwork';
import { clearLegacyDraftPhotos, clearOfflineQueue, draftPhotoUris } from '@/src/services/offline';
import { queryClient } from '@/src/services/queryClient';
import { useAuthStore } from '@/src/store/authStore';
import { useOfflineStore } from '@/src/store/offlineStore';
import { invalidateScanOwner, useScanSessionStore } from '@/src/store/scanSessionStore';

/**
 * Removes everything on this device that belongs to the signed-in account:
 * cached server data, unsent offline photos, cached summaries and the scan
 * in progress. Notification ownership is reconciled at the session transition.
 */
export async function clearLocalUserData(userId?: string | null): Promise<void> {
  queryClient.clear();
  useScanSessionStore.getState().clear();
  useOfflineStore.getState().reset();
  try {
    const drafts = await clearOfflineQueue(userId ?? undefined);
    drafts.flatMap(draftPhotoUris).forEach((uri) => deleteLocalImage(uri));
  } catch {
    // Storage unavailable; nothing more can be done here.
  }
  await clearUserCache(userId);
}

/** Loads the server-authoritative profile outside the auth callback. */
async function loadProfile(userId: string): Promise<void> {
  try {
    const profile = await fetchProfile(userId);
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
  const { isConnected } = useNetwork();
  const wasConnected = useRef(isConnected);
  useEffect(() => {
    const userId = useAuthStore.getState().user?.id;
    if (userId && isConnected && !wasConnected.current) void loadProfile(userId);
    wasConnected.current = isConnected;
  }, [isConnected]);

  useEffect(() => {
    void clearLegacyScanCache();
    void clearLegacyDraftPhotos().catch(() => undefined);
    let active = true;
    let lastUserId: string | null = null;
    const store = useAuthStore.getState();

    const subscription = onAuthStateChange((event, session) => {
      if (!active) return;
      const previousUserId = lastUserId;
      const nextUserId = session?.user.id ?? null;
      lastUserId = nextUserId;
      if (previousUserId && nextUserId && previousUserId !== nextUserId) {
        queryClient.clear();
        useScanSessionStore.getState().clear();
        useOfflineStore.getState().reset();
        void clearUserCache(previousUserId);
      }
      if (
        previousUserId && nextUserId === previousUserId &&
        (event === 'PASSWORD_RECOVERY' ||
          (event === 'SIGNED_IN' && session?.access_token !== useAuthStore.getState().session?.access_token))
      ) invalidateScanOwner();
      store.setSession(session, event);
      if (previousUserId && previousUserId !== nextUserId) {
        void cleanUpReminderOwnership(previousUserId);
      }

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
        if (active) {
          store.setInitialized(true);
          void cleanUpReminderOwnership();
        }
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
    await deleteAccountRequest();
  }, []);

  const saveProfile = useCallback(
    async (changes: Partial<EditableProfileFields>, expectedUserId?: string) => {
      const userId = useAuthStore.getState().user?.id;
      if (!userId || (expectedUserId && expectedUserId !== userId)) throw new Error('errors.sessionExpired');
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
