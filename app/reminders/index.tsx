import { useCallback, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { openSettings } from 'expo-linking';
import { useTranslation } from 'react-i18next';
import { CareHistory } from '@/src/components/reminders/CareHistory';
import { Button } from '@/src/components/ui/Button';
import { Card } from '@/src/components/ui/Card';
import { EmptyState } from '@/src/components/ui/EmptyState';
import { ErrorState } from '@/src/components/ui/ErrorState';
import { IconButton } from '@/src/components/ui/IconButton';
import { Notice } from '@/src/components/ui/Notice';
import { OfflineBanner } from '@/src/components/ui/OfflineBanner';
import { Screen } from '@/src/components/ui/Screen';
import { SkeletonList } from '@/src/components/ui/Skeleton';
import { Text } from '@/src/components/ui/Text';
import { pushOnce } from '@/src/components/navigation/pushOnce';
import { useListContentStyle } from '@/src/hooks/useListContentStyle';
import { useLocale } from '@/src/hooks/useLocale';
import { useResponsiveWidth } from '@/src/hooks/useResponsiveWidth';
import { usePlants } from '@/src/hooks/usePlants';
import {
  useCareHistory,
  useCompleteReminder,
  useDeleteReminder,
  useNotificationPermission,
  useReminders,
  useScheduledReminderIds,
} from '@/src/hooks/useReminders';
import { useTheme } from '@/src/hooks/useTheme';
import { isDoneToday, isScheduledHere } from '@/src/services/reminders';
import { useSettingsStore } from '@/src/store/settingsStore';
import { spacing } from '@/src/theme';
import type { Reminder } from '@/src/types/database';
import { errorMessageKey } from '@/src/utils/errors';
import { formatDateTime, formatTime } from '@/src/utils/format';
import { showAlert } from '@/src/utils/alert';

export default function RemindersScreen() {
  const { t } = useTranslation();
  const { columns } = useResponsiveWidth();
  const listContent = useListContentStyle();
  const { colors } = useTheme();
  const locale = useLocale();
  const reminders = useReminders();
  const scheduled = useScheduledReminderIds();
  const permission = useNotificationPermission();
  const plants = usePlants();
  const remove = useDeleteReminder();
  const history = useCareHistory();
  const complete = useCompleteReminder();
  const completeLock = useRef(false);
  const notificationsEnabled = useSettingsStore((s) => s.notificationsEnabled);
  const [errorKey, setErrorKey] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const deleteLock = useRef(false);

  const refetchPermission = permission.refetch;
  const refetchScheduled = scheduled.refetch;
  // The user may have changed the permission in system settings meanwhile.
  useFocusEffect(
    useCallback(() => {
      void refetchPermission();
      void refetchScheduled();
    }, [refetchPermission, refetchScheduled]),
  );

  // Read once per visit; enough to tell a passed one-time reminder from a missing one.
  const [openedAt] = useState(() => Date.now());
  const data = reminders.data ?? [];
  const scheduledIds = scheduled.data ? new Set(scheduled.data) : null;

  const whenText = (reminder: Reminder) => {
    const time = formatTime(reminder.due_at, locale);
    if (reminder.recurrence === 'daily') return t('reminders.everyDayAt', { time });
    if (reminder.recurrence === 'weekly') {
      const day = new Date(reminder.due_at).toLocaleDateString(locale, { weekday: 'long' });
      return t('reminders.everyWeekAt', { day, time });
    }
    return formatDateTime(reminder.due_at, locale);
  };

  /** Explains a reminder that will not ring on this phone, if that is the case. */
  const statusText = (reminder: Reminder) => {
    if (!scheduledIds) return null;
    if (isScheduledHere(reminder, scheduledIds)) return null;
    const past = reminder.recurrence === 'none' && new Date(reminder.due_at).getTime() <= openedAt;
    return t(past ? 'reminders.past' : 'reminders.notOnDevice');
  };

  const markDone = (reminder: Reminder) => {
    if (completeLock.current) return;
    completeLock.current = true;
    setErrorKey(null);
    complete.mutate(reminder, {
      onError: (error) => setErrorKey(errorMessageKey(error, 'errors.saveFailed')),
      onSettled: () => {
        completeLock.current = false;
      },
    });
  };

  const confirmDelete = (reminder: Reminder) => {
    showAlert(t('reminders.deleteTitle'), t(reminder.completed ? 'reminders.deleteDoneBody' : 'reminders.deleteBody'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.delete'),
        style: 'destructive',
        onPress: () => {
          if (deleteLock.current) return;
          deleteLock.current = true;
          setErrorKey(null);
          remove.mutate(reminder, {
            onError: (error) => setErrorKey(errorMessageKey(error, 'errors.deleteFailed')),
            onSettled: () => {
              deleteLock.current = false;
            },
          });
        },
      },
    ]);
  };

  const refresh = async () => {
    setRefreshing(true);
    await Promise.allSettled([reminders.refetch(), history.refetch(), scheduled.refetch(), permission.refetch()]);
    setRefreshing(false);
  };

  const empty = reminders.isLoading ? (
    <SkeletonList />
  ) : reminders.isError ? (
    <ErrorState
      message={t(errorMessageKey(reminders.error, 'errors.loadFailed'))}
      onRetry={() => void reminders.refetch()}
      retrying={reminders.isFetching}
    />
  ) : (
    <EmptyState
      title={t('reminders.emptyTitle')}
      description={t('reminders.emptyBody')}
      icon="notifications-outline"
    />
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
            <Notice message={t('reminders.localNote')} />
            {!notificationsEnabled ? (
              <Notice
                tone="warning"
                message={t('reminders.disabledInApp')}
                actionLabel={t('titles.settings')}
                onAction={() => pushOnce('/settings')}
              />
            ) : permission.data === false ? (
              <Notice
                tone="warning"
                title={t('reminders.deniedTitle')}
                message={t('reminders.deniedBody')}
                actionLabel={t('common.openSettings')}
                onAction={() => void openSettings()}
              />
            ) : null}
            <Button
              title={t('reminders.add')}
              onPress={() => pushOnce('/reminders/new')}
              disabled={!notificationsEnabled}
              fullWidth
            />
            {errorKey ? <Notice tone="error" message={t(errorKey)} /> : null}
          </View>
        }
        ListEmptyComponent={empty}
        ListFooterComponent={<CareHistory onDelete={confirmDelete} />}
        renderItem={({ item }) => {
          const plant = plants.data?.find((p) => p.id === item.plant_id);
          const status = statusText(item);
          return (
            <View style={styles.cell}>
            <Card>
              <View style={styles.row}>
                <View style={styles.main}>
                  <Text variant="label">{item.title}</Text>
                  <Text variant="bodySmall">{whenText(item)}</Text>
                  {plant ? (
                    <Text secondary variant="caption">
                      {t('reminders.forPlant', { name: plant.name })}
                    </Text>
                  ) : null}
                  {status ? <Text variant="caption">{status}</Text> : null}
                </View>
                <IconButton
                  name="create-outline"
                  color={colors.primary}
                  label={t('reminders.editLabel', { title: item.title })}
                  disabled={!notificationsEnabled}
                  onPress={() => pushOnce(`/reminders/edit/${item.id}`)}
                />
                <IconButton
                  name="trash-outline"
                  color={colors.error}
                  label={t('reminders.deleteLabel', { title: item.title })}
                  disabled={remove.isPending}
                  onPress={() => confirmDelete(item)}
                />
              </View>
              {isDoneToday(item, history.data ?? []) ? (
                <Text variant="bodySmall">{t('reminders.doneToday')}</Text>
              ) : (
                <Button
                  title={t('reminders.markDone')}
                  variant="secondary"
                  onPress={() => markDone(item)}
                  loading={complete.isPending && complete.variables?.id === item.id}
                  disabled={complete.isPending}
                />
              )}
            </Card>
            </View>
          );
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
  list: { padding: spacing.lg, gap: spacing.md, flexGrow: 1 },
  columns: { gap: spacing.md },
  cell: { flex: 1 },
  header: { gap: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  main: { flex: 1, minWidth: 0, gap: spacing.xs },
});
