import { useLocalSearchParams } from 'expo-router';
import { ReminderForm } from '@/src/components/reminders/ReminderForm';
import { useCreateReminder } from '@/src/hooks/useReminders';

export default function NewReminderScreen() {
  const params = useLocalSearchParams<{ plantId?: string }>();
  const plantId = Array.isArray(params.plantId) ? params.plantId[0] : params.plantId;
  const create = useCreateReminder();
  return <ReminderForm initialPlantId={plantId} saving={create.isPending} onSubmit={create.mutate} />;
}
