import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Button } from '@/src/components/ui/Button';
import { EmptyState } from '@/src/components/ui/EmptyState';
import { Screen } from '@/src/components/ui/Screen';

export default function NotFoundScreen() {
  const { t } = useTranslation();
  return (
    <Screen>
      <EmptyState title={t('notFound.title')} description={t('notFound.body')} icon="help-circle-outline" />
      <Button title={t('notFound.home')} onPress={() => router.replace('/')} fullWidth />
    </Screen>
  );
}
