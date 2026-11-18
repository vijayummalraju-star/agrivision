import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Screen } from '@/src/components/ui/Screen';
import { Text } from '@/src/components/ui/Text';
import { Button } from '@/src/components/ui/Button';
import { Card } from '@/src/components/ui/Card';
import { Loading } from '@/src/components/ui/Loading';
import { DisclaimerBanner } from '@/src/components/ui/DisclaimerBanner';
import { useAuth } from '@/src/hooks/useAuth';
import { useScans } from '@/src/hooks/useScans';
import { usePlants } from '@/src/hooks/usePlants';
import { spacing } from '@/src/theme';

export default function HomeTab() {
  const { t } = useTranslation();
  const { profile } = useAuth();
  const scans = useScans();
  const plants = usePlants();

  if (scans.isLoading || plants.isLoading) {
    return <Loading message={t('common.loading')} />;
  }

  const recent = (scans.data ?? []).slice(0, 3);

  return (
    <Screen scroll>
      <Text variant="display" accessibilityRole="header">
        {t('home.greeting')}
        {profile?.display_name ? `, ${profile.display_name}` : ''}
      </Text>
      <Text secondary style={styles.tagline}>
        {t('app.tagline')}
      </Text>

      <Button title={t('home.scanCta')} onPress={() => router.push('/scan/capture')} fullWidth style={styles.cta} />

      <DisclaimerBanner />

      <View style={styles.section}>
        <Text variant="subtitle">{t('home.recentScans')}</Text>
        {recent.length === 0 ? (
          <Text secondary>{t('history.empty')}</Text>
        ) : (
          recent.map((scan) => (
            <Card key={scan.id} onPress={() => router.push(`/scan/result/${scan.id}`)}>
              <Text variant="label">{new Date(scan.created_at).toLocaleString()}</Text>
              <Text secondary variant="bodySmall">
                Status: {scan.status}
              </Text>
            </Card>
          ))
        )}
      </View>

      <View style={styles.section}>
        <Text variant="subtitle">{t('home.myPlants')}</Text>
        <Text secondary>{(plants.data ?? []).length} plants tracked</Text>
        <Button title={t('plants.add')} variant="outline" onPress={() => router.push('/plants/new')} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  tagline: { marginTop: spacing.xs, marginBottom: spacing.lg },
  cta: { marginBottom: spacing.lg },
  section: { gap: spacing.md, marginTop: spacing.xl },
});