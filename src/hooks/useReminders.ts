import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getScheduledReminderIds, hasNotificationPermission } from '@/src/services/notifications';
import {
  completeReminder,
  createReminder,
  deleteReminder,
  listCompletedReminders,
  listReminders,
  updateReminder,
  type ReminderInput,
} from '@/src/services/reminders';
import { useAuthStore } from '@/src/store/authStore';
import type { Reminder } from '@/src/types/database';

export const reminderKeys = {
  all: ['reminders'] as const,
  list: (userId: string | undefined) => ['reminders', 'list', userId] as const,
  history: (userId: string | undefined) => ['reminders', 'history', userId] as const,
  scheduled: (userId: string | undefined) => ['reminders', 'scheduled', userId] as const,
  permission: ['reminders', 'permission'] as const,
};

export function useReminders() {
  const userId = useAuthStore((s) => s.user?.id);
  return useQuery({
    queryKey: reminderKeys.list(userId),
    queryFn: () => listReminders(userId!),
    enabled: Boolean(userId),
  });
}

export function useCareHistory() {
  const userId = useAuthStore((s) => s.user?.id);
  return useQuery({
    queryKey: reminderKeys.history(userId),
    queryFn: () => listCompletedReminders(userId!),
    enabled: Boolean(userId),
  });
}

/** Ids of the notifications that are really scheduled on this device. */
export function useScheduledReminderIds() {
  const userId = useAuthStore((s) => s.user?.id);
  return useQuery({
    queryKey: reminderKeys.scheduled(userId),
    enabled: Boolean(userId),
    queryFn: () => getScheduledReminderIds(userId!),
    staleTime: 0,
    networkMode: 'always',
  });
}

export function useNotificationPermission() {
  return useQuery({
    queryKey: reminderKeys.permission,
    queryFn: hasNotificationPermission,
    staleTime: 0,
    networkMode: 'always',
  });
}

export function useCreateReminder() {
  const userId = useAuthStore((s) => s.user?.id);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: ReminderInput) => {
      if (!userId) throw new Error('errors.sessionExpired');
      return createReminder(userId, input);
    },
    onSettled: () => void queryClient.invalidateQueries({ queryKey: reminderKeys.all }),
  });
}

export function useUpdateReminder(reminder: Reminder) {
  const userId = useAuthStore((s) => s.user?.id);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: ReminderInput) => {
      if (!userId) throw new Error('errors.sessionExpired');
      return updateReminder(userId, reminder, input);
    },
    onSettled: () => void queryClient.invalidateQueries({ queryKey: reminderKeys.all }),
  });
}

export function useCompleteReminder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (reminder: Reminder) => completeReminder(reminder),
    // Awaited, so the button stays busy until the list shows the change.
    onSettled: () => queryClient.invalidateQueries({ queryKey: reminderKeys.all }),
  });
}

export function useDeleteReminder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (reminder: Reminder) => deleteReminder(reminder),
    onSettled: () => void queryClient.invalidateQueries({ queryKey: reminderKeys.all }),
  });
}
