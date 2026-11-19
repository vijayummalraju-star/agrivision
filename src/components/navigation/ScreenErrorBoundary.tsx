import type { ErrorBoundaryProps } from 'expo-router';
import { Button } from '@/src/components/ui/Button';
import { Screen } from '@/src/components/ui/Screen';
import { Text } from '@/src/components/ui/Text';
import i18n from '@/src/i18n';

/** Translated fallback when a screen throws. The raw error is not shown. */
export function ScreenErrorBoundary({ retry }: ErrorBoundaryProps) {
  return (
    <Screen>
      <Text variant="title">{i18n.t('shell.errorTitle')}</Text>
      <Text secondary>{i18n.t('shell.errorBody')}</Text>
      <Button title={i18n.t('common.retry')} onPress={() => void retry()} fullWidth />
    </Screen>
  );
}
