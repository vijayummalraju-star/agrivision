import { useCallback } from 'react';
import { updateProfile } from '@/src/services/auth';
import { useAuthStore } from '@/src/store/authStore';

/** Consent is recorded by the server before the app can send any photo. */
export function useAiConsent() {
  const userId = useAuthStore((s) => s.user?.id);
  const hasConsent = useAuthStore((s) =>
    Boolean(s.user && s.profile?.id === s.user.id && s.profile.ai_consent_at),
  );

  const grant = useCallback(async () => {
    if (!userId || useAuthStore.getState().user?.id !== userId) {
      throw new Error('errors.sessionExpired');
    }
    const profile = await updateProfile(userId, { ai_consent_at: new Date().toISOString() });
    if (useAuthStore.getState().user?.id !== userId) throw new Error('errors.sessionExpired');
    useAuthStore.getState().setProfile(profile);
  }, [userId]);

  return { hasConsent, grant };
}
