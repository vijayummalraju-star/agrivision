import { useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Platform, RefreshControl, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { pushOnce } from '@/src/components/navigation/pushOnce';
import { openScanTab } from '@/src/components/scan/openScanTab';
import { ScanCard } from '@/src/components/scan/ScanCard';
import { Card } from '@/src/components/ui/Card';
import { ChipGroup } from '@/src/components/ui/ChipGroup';
import { EmptyState } from '@/src/components/ui/EmptyState';
import { ErrorState } from '@/src/components/ui/ErrorState';
import { IconButton } from '@/src/components/ui/IconButton';
import { Notice } from '@/src/components/ui/Notice';
import { OfflineBanner } from '@/src/components/ui/OfflineBanner';
import { Screen } from '@/src/components/ui/Screen';
import { SkeletonList } from '@/src/components/ui/Skeleton';
import { Text } from '@/src/components/ui/Text';
import { TextInput } from '@/src/components/ui/TextInput';
import { useDebouncedValue } from '@/src/hooks/useDebouncedValue';
import { useListContentStyle } from '@/src/hooks/useListContentStyle';
import { useLocale } from '@/src/hooks/useLocale';
import { useDeleteScan, useScanHistory } from '@/src/hooks/useScans';
import { useTheme } from '@/src/hooks/useTheme';
import { asDraftErrorKey, type OfflineQueueItem } from '@/src/services/offline';
import type { ScanFilter } from '@/src/services/scans';
import { useAuthStore } from '@/src/store/authStore';
import { useOfflineStore } from '@/src/store/offlineStore';
import { spacing } from '@/src/theme';
import type { Scan } from '@/src/types/database';
import { errorMessageKey } from '@/src/utils/errors';
import { formatDateTime } from '@/src/utils/format';
import { showAlert } from '@/src/utils/alert';

const FILTERS: ScanFilter[] = ['all', 'healthy', 'possible_issue', 'uncertain', 'not_a_plant', 'failed'];

export default function HistoryTab() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const locale = useLocale();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<ScanFilter>('all');
  const debouncedSearch = useDebouncedValue(search);
  const history = useScanHistory({ search: debouncedSearch, filter });
  const remove = useDeleteScan();
  const userId = useAuthStore((state) => state.user?.id);
  const drafts = useOfflineStore((s) => s.queue).filter((draft) => draft.userId === userId);
  const syncing = useOfflineStore((s) => s.syncing);
  const [deleteErrorKey, setDeleteErrorKey] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const confirming = useRef(false);
  const listRef = useRef<FlatList<Scan>>(null);
  const listContent = useListContentStyle();

  const scans = history.data?.pages.flat() ?? [];
  const filtered = debouncedSearch.trim() !== '' || filter !== 'all';

  const refresh = async () => {
    setRefreshing(true);
    await history.refetch();
    setRefreshing(false);
  };

  const confirmDelete = (scan: Scan) => {
    if (confirming.current || remove.isPending) return;
    confirming.current = true;
    showAlert(t('history.deleteTitle'), t('history.deleteBody'), [
      { text: t('common.cancel'), style: 'cancel', onPress: () => { confirming.current = false; } },
      {
        text: t('common.delete'),
        style: 'destructive',
        onPress: () => {
          confirming.current = false;
          setDeleteErrorKey(null);
          remove.mutate(scan.id, {
            onError: (error) => setDeleteErrorKey(errorMessageKey(error, 'errors.deleteFailed')),
          });
        },
      },
    ], { onDismiss: () => { confirming.current = false; } });
    if (Platform.OS === 'web') confirming.current = false;
  };

  const confirmDiscardDraft = (draft: OfflineQueueItem) => {
    if (confirming.current || syncing) return;
    confirming.current = true;
    showAlert(t('history.discardDraftTitle'), t('history.discardDraftBody'), [
      { text: t('common.cancel'), style: 'cancel', onPress: () => { confirming.current = false; } },
      {
        text: t('history.discardDraft'),
        style: 'destructive',
        onPress: () => {
          confirming.current = false;
          void useOfflineStore.getState().removeItem(draft);
        },
      },
    ], { onDismiss: () => { confirming.current = false; } });
    if (Platform.OS === 'web') confirming.current = false;
  };

  const header = (
    <View style={styles.header}>
      <TextInput
        label={t('history.searchLabel')}
        placeholder={t('history.searchPlaceholder')}
        value={search}
        onChangeText={setSearch}
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="search"
        maxLength={60}
        onFocus={() => listRef.current?.scrollToOffset({ offset: 0, animated: true })}
      />
      <ChipGroup
        label={t('history.filterLabel')}
        options={FILTERS.map((value) => ({ value, label: t(`history.filters.${value}`) }))}
        value={filter}
        onChange={(value) => setFilter(value ?? 'all')}
      />
      {deleteErrorKey ? <Notice tone="error" message={t(deleteErrorKey)} /> : null}
      <OfflineBanner />

      {drafts.length > 0 ? (
        <Card>
          <Text variant="label">{t('history.draftsTitle')}</Text>
          <Text secondary variant="bodySmall">
            {t(syncing ? 'history.draftsSyncing' : 'history.draftsBody')}
          </Text>
          {drafts.map((draft) => {
            const draftError = asDraftErrorKey(draft.syncError);
            return (
            <View key={draft.id} style={styles.draft}>
              <View style={styles.draftText}>
                <Text variant="bodySmall">{formatDateTime(draft.createdAt, locale)}</Text>
                {draftError ? (
                  <Text secondary variant="caption">
                    {t(draftError)}
                  </Text>
                ) : null}
              </View>
              <IconButton
                name="close-circle-outline"
                color={colors.error}
                label={t('history.discardDraft')}
                onPress={() => confirmDiscardDraft(draft)}
                disabled={syncing}
              />
            </View>
            );
          })}
        </Card>
      ) : null}
    </View>
  );

  const empty = history.isLoading ? (
    <SkeletonList />
  ) : history.isError ? (
    <ErrorState
      message={t(errorMessageKey(history.error, 'errors.loadFailed'))}
      onRetry={() => void history.refetch()}
      retrying={history.isFetching}
    />
  ) : filtered ? (
    <EmptyState title={t('history.noMatches')} icon="search-outline" />
  ) : (
    <EmptyState
      title={t('history.empty')}
      actionLabel={t('history.scanNow')}
      onAction={openScanTab}
      icon="time-outline"
    />
  );

  return (
    <Screen padded={false} safeBottom={false} avoidKeyboard>
      <FlatList
        ref={listRef}
        style={styles.fill}
        contentContainerStyle={[styles.list, listContent]}
        data={scans}
        keyExtractor={(item) => item.id}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        ListHeaderComponent={header}
        ListEmptyComponent={empty}
        ListFooterComponent={
          history.isFetchingNextPage ? (
            <ActivityIndicator color={colors.primary} accessibilityLabel={t('common.loading')} />
          ) : undefined
        }
        renderItem={({ item }) => (
          <ScanCard
            scan={item}
            onPress={() => pushOnce(`/scan/result/${item.id}`)}
            onDelete={() => confirmDelete(item)}
          />
        )}
        onEndReachedThreshold={0.4}
        onEndReached={() => {
          if (history.hasNextPage && !history.isFetchingNextPage) void history.fetchNextPage();
        }}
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
  list: { padding: spacing.lg, gap: spacing.md },
  header: { gap: spacing.md },
  draft: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  draftText: { flex: 1, minWidth: 0 },
});
