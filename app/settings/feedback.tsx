import { useTranslation } from 'react-i18next';
import { ScanFeedback } from '@/src/components/scan/ScanFeedback';
import { OfflineBanner } from '@/src/components/ui/OfflineBanner';
import { Screen } from '@/src/components/ui/Screen';
import { Text } from '@/src/components/ui/Text';

/** General feedback about the app (not tied to one scan). */
export default function FeedbackScreen() {
  const { t } = useTranslation();
  return (
    <Screen scroll>
      <OfflineBanner />
      <Text secondary>{t('feedback.appBody')}</Text>
      <ScanFeedback title={t('feedback.appTitle')} />
    </Screen>
  );
}
