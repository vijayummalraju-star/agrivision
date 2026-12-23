import { useState } from 'react';
import { router } from 'expo-router';
import { RefreshControl, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { DiseaseCard } from '@/src/components/diseases/DiseaseCard';
import { pushOnce } from '@/src/components/navigation/pushOnce';
import { PlantCard } from '@/src/components/plants/PlantCard';
import { PhotoButtons } from '@/src/components/scan/PhotoButtons';
import { ScanCard } from '@/src/components/scan/ScanCard';
import { AgriVisionLogo } from '@/src/components/ui/AgriVisionLogo';
import { Button } from '@/src/components/ui/Button';
import { Card } from '@/src/components/ui/Card';
import { ChipGroup } from '@/src/components/ui/ChipGroup';
import { DemoBanner, DisclaimerBanner } from '@/src/components/ui/DisclaimerBanner';
import { Notice } from '@/src/components/ui/Notice';
import { OfflineBanner } from '@/src/components/ui/OfflineBanner';
import { Screen } from '@/src/components/ui/Screen';
import { SectionHeader } from '@/src/components/ui/SectionHeader';
import { SkeletonList } from '@/src/components/ui/Skeleton';
import { Text } from '@/src/components/ui/Text';
import { APP_CONFIG } from '@/src/constants/config';
import { tipIndexForDate } from '@/src/constants/crops';
import { useAuth } from '@/src/hooks/useAuth';
import { useDiseaseLibrary } from '@/src/hooks/useDiseases';
import { useLocale } from '@/src/hooks/useLocale';
import { usePhotoPicker } from '@/src/hooks/usePhotoPicker';
import { usePlants } from '@/src/hooks/usePlants';
import { useRecentScans, useScanCount } from '@/src/hooks/useScans';
import { useTheme } from '@/src/hooks/useTheme';
import { SUPPORTED_LOCALES } from '@/src/i18n';
import { useOfflineStore } from '@/src/store/offlineStore';
import { useSettingsStore } from '@/src/store/settingsStore';
import { iconSize, spacing } from '@/src/theme';

const PREVIEW_COUNT = 3;

export default function HomeTab() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { user, profile, saveProfile } = useAuth();
  const locale = useLocale();
  const setLocale = useSettingsStore((s) => s.setLocale);
  const picker = usePhotoPicker();
  const recent = useRecentScans(PREVIEW_COUNT);
  const scanCount = useScanCount();
  const plants = usePlants();
  const library = useDiseaseLibrary();
  const drafts = useOfflineStore((s) => s.queue.filter((draft) => draft.userId === user?.id).length);
  const [refreshing, setRefreshing] = useState(false);

  const refresh = async () => {
    setRefreshing(true);
    await Promise.allSettled([
      recent.refetch(),
      scanCount.refetch(),
      plants.refetch(),
      library.refetch(),
    ]);
    setRefreshing(false);
  };

  const name = profile?.display_name?.trim();
  const recentScans = recent.data?.scans ?? [];
  const plantList = plants.data ?? [];
  const diseases = (library.data?.diseases ?? []).slice(0, PREVIEW_COUNT);
  // Numbers come from the database; a dash is shown when they are not known.
  const stat = (value: number | undefined) => (value === undefined ? '–' : String(value));

  return (
    <Screen
      scroll
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => void refresh()}
          tintColor={colors.primary}
          colors={[colors.primary]}
        />
      }
    >
      <View style={styles.header}>
        <AgriVisionLogo />
        <View style={styles.headerText}>
          <Text variant="display">
            {name ? t('home.greetingName', { name }) : t('home.greeting')}
          </Text>
          <Text secondary>{t('app.tagline')}</Text>
        </View>
      </View>

      <Card>
        <ChipGroup
          label={t('settings.language')}
          options={SUPPORTED_LOCALES.map((item) => ({ value: item.code, label: item.label }))}
          value={locale}
          onChange={(value) => {
            if (!value) return;
            setLocale(value);
            // Remembered on the account as well; not essential if it fails.
            saveProfile({ locale: value }).catch(() => undefined);
          }}
        />
      </Card>

      {APP_CONFIG.demoMode ? <DemoBanner /> : null}
      <OfflineBanner />

      <PhotoButtons picker={picker} />

      {drafts > 0 ? (
        <Notice
          message={t('home.draftsWaiting', { drafts })}
          actionLabel={t('home.viewDrafts')}
          onAction={() => router.navigate('/(tabs)/history')}
        />
      ) : null}

      <View style={styles.stats}>
        <Stat label={t('home.statScans')} value={stat(scanCount.data)} />
        <Stat label={t('home.statPlants')} value={stat(plants.data?.length)} />
        <Stat label={t('home.statDrafts')} value={String(drafts)} />
      </View>

      <Card>
        <View style={styles.tipHeader}>
          <Ionicons name="bulb-outline" size={iconSize.md} color={colors.primary} accessibilityElementsHidden />
          <Text variant="label" style={styles.tipTitle}>{t('home.tipTitle')}</Text>
        </View>
        <Text variant="bodySmall">{t(`tips.${tipIndexForDate()}`)}</Text>
      </Card>

      <SectionHeader
        title={t('home.recentScans')}
        actionLabel={t('common.seeAll')}
        onAction={() => router.navigate('/(tabs)/history')}
      />
      {recent.data?.fromCache ? (
        <Text secondary variant="caption">
          {t('offline.savedCopy')}
        </Text>
      ) : null}
      {recent.isLoading ? (
        <SkeletonList count={2} />
      ) : recent.isError ? (
        <Text secondary>{t('home.recentUnavailable')}</Text>
      ) : recentScans.length === 0 ? (
        <Text secondary>{t('history.empty')}</Text>
      ) : (
        recentScans.map((scan) => (
          <ScanCard
            key={scan.id}
            scan={scan}
            onPress={() => pushOnce(`/scan/result/${scan.id}`)}
          />
        ))
      )}

      <SectionHeader
        title={t('home.myPlants')}
        actionLabel={t('common.seeAll')}
        onAction={() => router.navigate('/(tabs)/plants')}
      />
      {plants.isLoading ? (
        <SkeletonList count={1} />
      ) : plantList.length === 0 ? (
        <>
          <Text secondary>{t('plants.empty')}</Text>
          <Button
            title={t('plants.add')}
            variant="outline"
            onPress={() => pushOnce('/plants/new')}
          />
        </>
      ) : (
        plantList
          .slice(0, PREVIEW_COUNT)
          .map((plant) => (
            <PlantCard
              key={plant.id}
              plant={plant}
              onPress={() => pushOnce(`/plants/${plant.id}`)}
            />
          ))
      )}

      <SectionHeader
        title={t('home.commonIssues')}
        actionLabel={t('home.browseLibrary')}
        onAction={() => pushOnce('/diseases')}
      />
      {library.isLoading ? (
        <SkeletonList count={1} />
      ) : diseases.length === 0 ? (
        <Text secondary>{t('home.libraryUnavailable')}</Text>
      ) : (
        diseases.map((disease) => (
          <DiseaseCard
            key={disease.id}
            disease={disease}
            onPress={() => pushOnce(`/diseases/${disease.id}`)}
          />
        ))
      )}

      <SectionHeader title={t('home.moreTitle')} />
      <Card
        onPress={() => pushOnce('/assistant')}
        accessibilityLabel={t('home.assistantTitle')}
      >
        <Text variant="subtitle">{t('home.assistantTitle')}</Text>
        <Text secondary variant="bodySmall">
          {t('home.assistantBody')}
        </Text>
      </Card>
      <Card
        onPress={() => pushOnce('/reminders')}
        accessibilityLabel={t('home.remindersTitle')}
      >
        <Text variant="subtitle">{t('home.remindersTitle')}</Text>
        <Text secondary variant="bodySmall">
          {t('home.remindersBody')}
        </Text>
      </Card>
      <Card onPress={() => pushOnce('/weather')} accessibilityLabel={t('titles.weather')}>
        <Text variant="subtitle">{t('titles.weather')}</Text>
        <Text secondary variant="bodySmall">
          {t('home.weatherBody')}
        </Text>
      </Card>
      <Card onPress={() => pushOnce('/experts')} accessibilityLabel={t('titles.experts')}>
        <Text variant="subtitle">{t('titles.experts')}</Text>
        <Text secondary variant="bodySmall">
          {t('home.expertsBody')}
        </Text>
      </Card>

      <DisclaimerBanner short />
    </Screen>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <Card style={styles.stat} accessible accessibilityLabel={`${label}: ${value}`}>
      <Text variant="title" style={styles.statText}>
        {value}
      </Text>
      <Text secondary variant="caption" style={styles.statText}>
        {label}
      </Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  headerText: { flex: 1, minWidth: 0 },
  stats: { flexDirection: 'row', alignItems: 'stretch', gap: spacing.sm },
  stat: { flex: 1, minWidth: 0, alignItems: 'center', paddingVertical: spacing.md, paddingHorizontal: spacing.sm },
  statText: { textAlign: 'center' },
  tipHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  tipTitle: { flex: 1, minWidth: 0 },
});
