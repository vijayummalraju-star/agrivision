import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { pushOnce } from '@/src/components/navigation/pushOnce';
import { AssessmentBadge } from '@/src/components/scan/AssessmentBadge';
import { scanBadgeStatus } from '@/src/components/scan/ScanCard';
import { ScanPhoto } from '@/src/components/scan/ScanPhoto';
import { Button } from '@/src/components/ui/Button';
import { Card } from '@/src/components/ui/Card';
import { Checkbox } from '@/src/components/ui/Checkbox';
import { DisclaimerBanner } from '@/src/components/ui/DisclaimerBanner';
import { EmptyState } from '@/src/components/ui/EmptyState';
import { ErrorState } from '@/src/components/ui/ErrorState';
import { LinkText } from '@/src/components/ui/LinkText';
import { Notice } from '@/src/components/ui/Notice';
import { OfflineBanner } from '@/src/components/ui/OfflineBanner';
import { Screen } from '@/src/components/ui/Screen';
import { SkeletonList } from '@/src/components/ui/Skeleton';
import { Text } from '@/src/components/ui/Text';
import { useLocale } from '@/src/hooks/useLocale';
import { usePlant } from '@/src/hooks/usePlants';
import { useScanHistory } from '@/src/hooks/useScans';
import { spacing } from '@/src/theme';
import type { Scan } from '@/src/types/database';
import { errorMessageKey } from '@/src/utils/errors';
import { formatDate, formatDateTime } from '@/src/utils/format';

/** Finished scans of one plant in time order, two of which can be compared. */
export default function PlantTimelineScreen() {
  const { t } = useTranslation();
  const locale = useLocale();
  const { id } = useLocalSearchParams<{ id: string }>();
  const plant = usePlant(id);
  const history = useScanHistory({ plantId: id });
  const [selected, setSelected] = useState<string[]>([]);

  const scans = (history.data?.pages.flat() ?? []).filter(
    (scan) => scan.status === 'completed' && scan.assessment_status !== 'not_a_plant',
  );
  // A third choice replaces the oldest one.
  const toggle = (scanId: string) =>
    setSelected((ids) =>
      ids.includes(scanId) ? ids.filter((item) => item !== scanId) : [...ids, scanId].slice(-2),
    );
  const pair = scans
    .filter((scan) => selected.includes(scan.id))
    .sort((a, b) => a.created_at.localeCompare(b.created_at));

  return (
    <Screen scroll>
      <OfflineBanner />
      {plant.data ? <Text variant="title">{plant.data.name}</Text> : null}
      <Text secondary>{t('timeline.intro')}</Text>

      {pair.length === 2 ? (
        <View style={styles.compare}>
          <Text variant="subtitle">{t('timeline.compareTitle')}</Text>
          <View style={styles.columns}>
            <CompareColumn scan={pair[0]} heading={t('timeline.earlier')} />
            <CompareColumn scan={pair[1]} heading={t('timeline.later')} />
          </View>
          <Notice message={t('timeline.compareNote')} />
        </View>
      ) : null}

      {history.isLoading ? (
        <SkeletonList />
      ) : history.isError ? (
        <ErrorState
          message={t(errorMessageKey(history.error, 'errors.loadFailed'))}
          onRetry={() => void history.refetch()}
          retrying={history.isFetching}
        />
      ) : scans.length === 0 ? (
        <EmptyState title={t('timeline.empty')} icon="images-outline" />
      ) : (
        scans.map((scan) => {
          const date = formatDateTime(scan.created_at, locale);
          return (
            <Card key={scan.id}>
              <View style={styles.row}>
                <ScanPhoto storagePath={scan.storage_path} label={t('timeline.photoLabel', { date })} size={88} />
                <View style={styles.main}>
                  <LinkText label={date} onPress={() => pushOnce(`/scan/result/${scan.id}`)} />
                  <AssessmentBadge status={scanBadgeStatus(scan)} />
                </View>
              </View>
              {scan.summary ? (
                <Text secondary variant="bodySmall" numberOfLines={3}>
                  {scan.summary}
                </Text>
              ) : null}
              {scans.length > 1 ? (
                <Checkbox
                  checked={selected.includes(scan.id)}
                  onChange={() => toggle(scan.id)}
                  label={t('timeline.select', { date })}
                />
              ) : null}
            </Card>
          );
        })
      )}
      {history.hasNextPage ? (
        <Button
          title={t('common.loadMore')}
          variant="outline"
          onPress={() => void history.fetchNextPage()}
          loading={history.isFetchingNextPage}
          fullWidth
        />
      ) : null}
      <DisclaimerBanner short />
    </Screen>
  );
}

function CompareColumn({ scan, heading }: { scan: Scan; heading: string }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const date = formatDate(scan.created_at, locale);
  return (
    <View style={styles.column}>
      <Text variant="label">{heading}</Text>
      <ScanPhoto storagePath={scan.storage_path} label={t('timeline.photoLabel', { date })} />
      <Text variant="caption">{date}</Text>
      <AssessmentBadge status={scanBadgeStatus(scan)} />
      {scan.summary ? <Text variant="bodySmall">{scan.summary}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  compare: { gap: spacing.md },
  columns: { flexDirection: 'row', gap: spacing.md },
  column: { flex: 1, minWidth: 0, gap: spacing.xs },
  row: { flexDirection: 'row', gap: spacing.md, alignItems: 'center' },
  main: { flex: 1, minWidth: 0, gap: spacing.xs },
});
