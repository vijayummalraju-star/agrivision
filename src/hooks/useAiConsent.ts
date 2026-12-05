import { useCallback } from 'react';
import { updateProfile } from '@/src/services/auth';
import { useAuthStore } from '@/src/store/authStore';
import { useSettingsStore } from '@/src/store/settingsStore';

/**
 * Whether this account agreed that its plant photos are sent to an AI
 * service. The answer is saved on the device (so it is known offline) and in
 * profiles.ai_consent_at.
 */
export function useAiConsent() {
  const userId = useAuthStore((s) => s.user?.id);
  const profileConsent = useAuthStore((s) =>
    s.profile?.id === userId ? s.profile?.ai_consent_at : null,
  );
  const localConsent = useSettingsStore((s) => (userId ? s.aiConsent[userId] : undefined));

  const grant = useCallback(async () => {
    if (!userId) return;
    const at = new Date().toISOString();
    useSettingsStore.getState().setAiConsent(userId, at);
    try {
      const profile = await updateProfile(userId, { ai_consent_at: at });
      if (useAuthStore.getState().user?.id === userId) useAuthStore.getState().setProfile(profile);
    } catch {
      // Offline: the profile is updated the next time it loads (see useAuth).
    }
  }, [userId]);

  return { hasConsent: Boolean(profileConsent || localConsent), grant };
}
