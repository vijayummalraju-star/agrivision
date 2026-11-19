import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { DemoBanner, DisclaimerBanner } from '@/src/components/ui/DisclaimerBanner';
import { Screen } from '@/src/components/ui/Screen';
import { Text } from '@/src/components/ui/Text';
import { APP_CONFIG } from '@/src/constants/config';
import { spacing } from '@/src/theme';

const SECTIONS = [1, 2, 3];

export default function AboutScreen() {
  const { t } = useTranslation();
  return (
    <Screen scroll>
      <Text variant="title">{t('app.name')}</Text>
      <Text secondary>{t('app.tagline')}</Text>
      <Text secondary variant="caption">
        {t('profile.version', { version: APP_CONFIG.version })}
      </Text>
      {APP_CONFIG.demoMode ? <DemoBanner /> : null}
      {SECTIONS.map((n) => (
        <View key={n} style={styles.section}>
          <Text variant="subtitle" accessibilityRole="header">
            {t(`legal.about.s${n}Title`)}
          </Text>
          <Text>{t(`legal.about.s${n}Body`)}</Text>
        </View>
      ))}
      <DisclaimerBanner />
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.sm },
});
