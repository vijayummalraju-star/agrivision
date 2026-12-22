import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useNetwork } from '@/src/hooks/useNetwork';
import { reminderKeys } from '@/src/hooks/useReminders';
import { restoreReminders } from '@/src/services/reminders';
import { useAuthStore } from '@/src/store/authStore';
import { useSettingsStore } from '@/src/store/settingsStore';

/** Puts the account's saved reminders back on this phone after sign-in, reinstall or a phone change. */
export function useReminderRestore(ready: boolean): void {
  const userId = useAuthStore((s) => s.user?.id);
  const enabled = useSettingsStore((s) => s.notificationsEnabled);
  const { isConnected } = useNetwork();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!ready || !userId || !enabled || !isConnected) return;
    void restoreReminders(userId)
      .then(() => queryClient.invalidateQueries({ queryKey: reminderKeys.scheduled(userId) }))
      // Offline or temporarily unavailable: tried again at the next launch or connection.
      .catch(() => undefined);
  }, [ready, userId, enabled, isConnected, queryClient]);
}
