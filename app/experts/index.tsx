import { useState } from 'react';
import { openURL } from 'expo-linking';
import { useTranslation } from 'react-i18next';
import { Button } from '@/src/components/ui/Button';
import { Card } from '@/src/components/ui/Card';
import { DisclaimerBanner } from '@/src/components/ui/DisclaimerBanner';
import { Notice } from '@/src/components/ui/Notice';
import { Screen } from '@/src/components/ui/Screen';
import { Text } from '@/src/components/ui/Text';
import { KISAN_CALL_CENTRE, KVK_PORTAL_URL } from '@/src/constants/expertHelp';

const PREPARE = ['photos', 'crop', 'spread', 'done'] as const;

export default function ExpertsScreen() {
  const { t } = useTranslation();
  const [errorKey, setErrorKey] = useState<string | null>(null);

  const open = async (url: string) => {
    setErrorKey(null);
    try {
      await openURL(url);
    } catch {
      setErrorKey('errors.openFailed');
    }
  };

  return (
    <Screen scroll>
      <Text>{t('experts.intro')}</Text>
      {errorKey ? <Notice tone="error" message={t(errorKey)} /> : null}

      <Card>
        <Text variant="subtitle">{t('experts.kccTitle')}</Text>
        <Text>{t('experts.kccBody')}</Text>
        <Text selectable variant="title">
          {KISAN_CALL_CENTRE.label}
        </Text>
        <Button title={t('experts.kccCall')} onPress={() => void open(KISAN_CALL_CENTRE.url)} fullWidth />
      </Card>

      <Card>
        <Text variant="subtitle">{t('experts.kvkTitle')}</Text>
        <Text>{t('experts.kvkBody')}</Text>
        <Button
          title={t('experts.kvkOpen')}
          variant="outline"
          onPress={() => void open(KVK_PORTAL_URL)}
          fullWidth
        />
      </Card>

      <Card>
        <Text variant="subtitle">{t('experts.prepareTitle')}</Text>
        {PREPARE.map((item) => (
          <Text key={item}>• {t(`experts.prepare.${item}`)}</Text>
        ))}
      </Card>

      <Text secondary variant="caption">
        {t('experts.note')}
      </Text>
      <DisclaimerBanner short />
    </Screen>
  );
}
