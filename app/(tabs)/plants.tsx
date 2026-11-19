import { useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { PlantCard } from '@/src/components/plants/PlantCard';
import { Button } from '@/src/components/ui/Button';
import { EmptyState } from '@/src/components/ui/EmptyState';
import { ErrorState } from '@/src/components/ui/ErrorState';
import { OfflineBanner } from '@/src/components/ui/OfflineBanner';
import { Screen } from '@/src/components/ui/Screen';
import { SkeletonList } from '@/src/components/ui/Skeleton';
import { pushOnce } from '@/src/components/navigation/pushOnce';
import { useListContentStyle } from '@/src/hooks/useListContentStyle';
import { usePlants } from '@/src/hooks/usePlants';
import { useResponsiveWidth } from '@/src/hooks/useResponsiveWidth';
import { useTheme } from '@/src/hooks/useTheme';
import { spacing } from '@/src/theme';
import { errorMessageKey } from '@/src/utils/errors';

export default function PlantsTab() {
  const { t } = useTranslation();
  const { columns } = useResponsiveWidth();
  const listContent = useListContentStyle();
  const { colors } = useTheme();
  const plants = usePlants();
  const [refreshing, setRefreshing] = useState(false);
  const data = plants.data ?? [];

  const refresh = async () => {
    setRefreshing(true);
    await plants.refetch();
    setRefreshing(false);
  };

  const empty = plants.isLoading ? (
    <SkeletonList />
  ) : plants.isError ? (
    <ErrorState
      message={t(errorMessageKey(plants.error, 'errors.loadFailed'))}
      onRetry={() => void plants.refetch()}
      retrying={plants.isFetching}
    />
  ) : (
    <EmptyState title={t('plants.emptyTitle')} description={t('plants.empty')} />
  );

  return (
    <Screen padded={false} safeBottom={false}>
      <FlatList
        key={columns}
        style={styles.fill}
        contentContainerStyle={[styles.list, listContent]}
        columnWrapperStyle={columns > 1 ? styles.columns : undefined}
        data={data}
        numColumns={columns}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={
          <View style={styles.header}>
            <OfflineBanner />
            <Button
              title={t('plants.add')}
              onPress={() => pushOnce('/plants/new')}
              fullWidth
            />
          </View>
        }
        ListEmptyComponent={empty}
        renderItem={({ item }) => (
          <View style={styles.cell}>
            <PlantCard
              plant={item}
              onPress={() => pushOnce(`/plants/${item.id}`)}
            />
          </View>
        )}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void refresh()}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  list: { padding: spacing.lg, gap: spacing.md, flexGrow: 1 },
  columns: { gap: spacing.md },
  cell: { flex: 1 },
  header: { gap: spacing.md },
});
