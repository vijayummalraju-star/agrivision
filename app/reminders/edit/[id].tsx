import { useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ReminderForm } from '@/src/components/reminders/ReminderForm';
import { EmptyState } from '@/src/components/ui/EmptyState';
import { ErrorState } from '@/src/components/ui/ErrorState';
import { Loading } from '@/src/components/ui/Loading';
import { Screen } from '@/src/components/ui/Screen';
import { useReminders, useUpdateReminder } from '@/src/hooks/useReminders';
import type { Reminder } from '@/src/types/database';
import { errorMessageKey } from '@/src/utils/errors';

export default function EditReminderScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const reminders = useReminders();
  const reminder = reminders.data?.find((item) => item.id === id);

  if (reminder) return <EditForm key={reminder.id} reminder={reminder} />;
  if (reminders.isLoading) return <Loading />;
  return (
    <Screen>
      {reminders.isError ? (
        <ErrorState
          message={t(errorMessageKey(reminders.error, 'errors.loadFailed'))}
          onRetry={() => void reminders.refetch()}
          retrying={reminders.isFetching}
        />
      ) : (
        <EmptyState title={t('reminders.notFound')} icon="notifications-outline" />
      )}
    </Screen>
  );
}

function EditForm({ reminder }: { reminder: Reminder }) {
  const update = useUpdateReminder(reminder);
  return <ReminderForm reminder={reminder} saving={update.isPending} onSubmit={update.mutate} />;
}
