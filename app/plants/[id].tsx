import { useRef, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { pushOnce } from '@/src/components/navigation/pushOnce';
import { CropCalendar } from '@/src/components/plants/CropCalendar';
import { CareHistory } from '@/src/components/reminders/CareHistory';
import { ScanCard } from '@/src/components/scan/ScanCard';
import { Button } from '@/src/components/ui/Button';
import { Card } from '@/src/components/ui/Card';
import { EmptyState } from '@/src/components/ui/EmptyState';
import { ErrorState } from '@/src/components/ui/ErrorState';
import { Loading } from '@/src/components/ui/Loading';
import { Notice } from '@/src/components/ui/Notice';
import { OfflineBanner } from '@/src/components/ui/OfflineBanner';
import { Screen } from '@/src/components/ui/Screen';
import { SectionHeader } from '@/src/components/ui/SectionHeader';
import { SkeletonList } from '@/src/components/ui/Skeleton';
import { Text } from '@/src/components/ui/Text';
import { useLocale } from '@/src/hooks/useLocale';
import { useDeletePlant, usePlant } from '@/src/hooks/usePlants';
import { useScanHistory } from '@/src/hooks/useScans';
import { spacing } from '@/src/theme';
import { errorMessageKey } from '@/src/utils/errors';
import { cropKeyFromValue, formatDate } from '@/src/utils/format';
import { showAlert } from '@/src/utils/alert';

export default function PlantDetailScreen() {
  const { t } = useTranslation();
  const locale = useLocale();
  const { id } = useLocalSearchParams<{ id: string }>();
  const plant = usePlant(id);
  const scans = useScanHistory({ plantId: id });
  const remove = useDeletePlant();
  const [deleteErrorKey, setDeleteErrorKey] = useState<string | null>(null);
  const deleteLock = useRef(false);

  if (plant.isLoading) return <Loading />;
  if (plant.isError) {
    return (
      <Screen>
        <ErrorState
          message={t(errorMessageKey(plant.error, 'errors.loadFailed'))}
          onRetry={() => void plant.refetch()}
          retrying={plant.isFetching}
        />
      </Screen>
    );
  }
  const row = plant.data;
  if (!row) {
    return (
      <Screen>
        <EmptyState title={t('errors.plantNotFound')} />
      </Screen>
    );
  }

  const cropKey = cropKeyFromValue(row.crop_type);
  const linkedScans = scans.data?.pages.flat() ?? [];

  const confirmDelete = () => {
    showAlert(t('plants.deleteTitle'), t('plants.deleteBody'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.delete'),
        style: 'destructive',
        onPress: () => {
          if (deleteLock.current) return;
          deleteLock.current = true;
          setDeleteErrorKey(null);
          remove.mutate(row.id, {
            onSuccess: () => {
              if (router.canGoBack()) router.back();
              else router.replace('/(tabs)/plants');
            },
            onError: (error) => {
              deleteLock.current = false;
              setDeleteErrorKey(errorMessageKey(error, 'errors.deleteFailed'));
            },
          });
        },
      },
    ]);
  };

  return (
    <Screen scroll>
      <OfflineBanner />
      <Text variant="title">{row.name}</Text>

      <Card>
        <Detail label={t('plants.cropType')} value={cropKey ? t(`crops.${cropKey}`) : row.crop_type} />
        <Detail label={t('plants.species')} value={row.species} />
        <Detail
          label={t('plants.plantingDate')}
          value={row.planting_date ? formatDate(row.planting_date, locale) : null}
        />
        <Detail label={t('plants.notes')} value={row.notes} />
        <Detail label={t('plants.added')} value={formatDate(row.created_at, locale)} />
      </Card>

      <View style={styles.actions}>
        <Button
          title={t('plants.scanThis')}
          onPress={() =>
            pushOnce({ pathname: '/scan/capture', params: { plantId: row.id } })
          }
          fullWidth
        />
        <Button
          title={t('plants.edit')}
          variant="outline"
          onPress={() => pushOnce(`/plants/edit/${row.id}`)}
          fullWidth
        />
        <Button
          title={t('plants.addReminder')}
          variant="outline"
          onPress={() => pushOnce({ pathname: '/reminders/new', params: { plantId: row.id } })}
          fullWidth
        />
      </View>

      <CropCalendar cropType={row.crop_type} plantingDate={row.planting_date} />
      <CareHistory plantId={row.id} limit={5} />

      <SectionHeader
        title={t('plants.scansTitle')}
        actionLabel={linkedScans.length > 0 ? t('timeline.open') : undefined}
        onAction={() => pushOnce(`/plants/timeline/${row.id}`)}
      />
      {scans.isLoading ? (
        <SkeletonList count={2} />
      ) : scans.isError ? (
        <ErrorState
          message={t(errorMessageKey(scans.error, 'errors.loadFailed'))}
          onRetry={() => void scans.refetch()}
          retrying={scans.isFetching}
        />
      ) : linkedScans.length === 0 ? (
        <Text secondary>{t('plants.noScans')}</Text>
      ) : (
        linkedScans.map((scan) => (
          <ScanCard
            key={scan.id}
            scan={scan}
            onPress={() => pushOnce(`/scan/result/${scan.id}`)}
          />
        ))
      )}
      {scans.hasNextPage ? (
        <Button
          title={t('common.loadMore')}
          variant="outline"
          onPress={() => void scans.fetchNextPage()}
          loading={scans.isFetchingNextPage}
          fullWidth
        />
      ) : null}

      {deleteErrorKey ? <Notice tone="error" message={t(deleteErrorKey)} /> : null}
      <Button
        title={t('plants.delete')}
        variant="danger"
        onPress={confirmDelete}
        loading={remove.isPending}
        fullWidth
        style={styles.delete}
      />
    </Screen>
  );
}

function Detail({ label, value }: { label: string; value: string | null | undefined }) {
  if (!value) return null;
  return (
    <View style={styles.detail}>
      <Text secondary variant="caption">
        {label}
      </Text>
      <Text style={styles.detailValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  actions: { gap: spacing.md },
  detail: { gap: spacing.xs, marginBottom: spacing.sm },
  detailValue: { flexShrink: 1 },
  delete: { marginTop: spacing.lg },
});
