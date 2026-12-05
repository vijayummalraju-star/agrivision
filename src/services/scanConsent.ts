import { fetchProfile } from '@/src/services/auth';
import { EdgeFunctionError } from '@/src/services/functionErrors';
import { useAuthStore } from '@/src/store/authStore';

export function hasScanConsent(userId: string | undefined): boolean {
  const { user, profile } = useAuthStore.getState();
  return Boolean(userId && user?.id === userId && profile?.id === userId && profile.ai_consent_at);
}

export function requireScanConsent(userId: string): void {
  if (useAuthStore.getState().user?.id !== userId) {
    throw new EdgeFunctionError('Session changed', 'UNAUTHORIZED', 401);
  }
  if (!hasScanConsent(userId)) {
    throw new EdgeFunctionError('AI photo processing has not been approved', 'CONSENT_REQUIRED', 403);
  }
}

/** A withdrawal on another device may not have reached this client's profile state. */
export async function requireFreshScanConsent(userId: string): Promise<void> {
  requireScanConsent(userId);
  const latest = await fetchProfile(userId);
  requireScanConsent(userId);
  if (!latest?.ai_consent_at) {
    const { profile } = useAuthStore.getState();
    if (profile?.id === userId) useAuthStore.getState().setProfile({ ...profile, ai_consent_at: null });
    throw new EdgeFunctionError('AI photo processing has not been approved', 'CONSENT_REQUIRED', 403);
  }
}
