import { useRef, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Button } from '@/src/components/ui/Button';
import { Card } from '@/src/components/ui/Card';
import { DisclaimerBanner } from '@/src/components/ui/DisclaimerBanner';
import { EmptyState } from '@/src/components/ui/EmptyState';
import { ErrorState } from '@/src/components/ui/ErrorState';
import { IconButton } from '@/src/components/ui/IconButton';
import { Notice } from '@/src/components/ui/Notice';
import { OfflineBanner } from '@/src/components/ui/OfflineBanner';
import { Screen } from '@/src/components/ui/Screen';
import { SkeletonList } from '@/src/components/ui/Skeleton';
import { Text } from '@/src/components/ui/Text';
import {
  useConversations,
  useDeleteAllConversations,
  useDeleteConversation,
} from '@/src/hooks/useAssistant';
import { pushOnce } from '@/src/components/navigation/pushOnce';
import { useListContentStyle } from '@/src/hooks/useListContentStyle';
import { useLocale } from '@/src/hooks/useLocale';
import { useResponsiveWidth } from '@/src/hooks/useResponsiveWidth';
import { useTheme } from '@/src/hooks/useTheme';
import { spacing } from '@/src/theme';
import type { Conversation } from '@/src/types/database';
import { errorMessageKey } from '@/src/utils/errors';
import { formatDateTime } from '@/src/utils/format';
import { showAlert } from '@/src/utils/alert';

export default function AssistantListScreen() {
  const { t } = useTranslation();
  const { columns } = useResponsiveWidth();
  const listContent = useListContentStyle();
  const { colors } = useTheme();
  const locale = useLocale();
  const conversations = useConversations();
  const remove = useDeleteConversation();
  const removeAll = useDeleteAllConversations();
  const [errorKey, setErrorKey] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const deleteLock = useRef(false);
  const data = conversations.data ?? [];

  const onDeleteError = (error: unknown) => setErrorKey(errorMessageKey(error, 'errors.deleteFailed'));

  const confirmDelete = (conversation: Conversation) => {
    showAlert(t('assistant.deleteTitle'), t('assistant.deleteBody'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.delete'),
        style: 'destructive',
        onPress: () => {
          if (deleteLock.current) return;
          deleteLock.current = true;
          setErrorKey(null);
          remove.mutate(conversation.id, {
            onError: onDeleteError,
            onSettled: () => {
              deleteLock.current = false;
            },
          });
        },
      },
    ]);
  };

  const confirmDeleteAll = () => {
    showAlert(t('assistant.deleteAllTitle'), t('assistant.deleteAllBody'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('assistant.deleteAll'),
        style: 'destructive',
        onPress: () => {
          if (deleteLock.current) return;
          deleteLock.current = true;
          setErrorKey(null);
          removeAll.mutate(undefined, {
            onError: onDeleteError,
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
    await conversations.refetch();
    setRefreshing(false);
  };

  const empty = conversations.isLoading ? (
    <SkeletonList />
  ) : conversations.isError ? (
    <ErrorState
      message={t(errorMessageKey(conversations.error, 'errors.loadFailed'))}
      onRetry={() => void conversations.refetch()}
      retrying={conversations.isFetching}
    />
  ) : (
    <EmptyState
      title={t('assistant.emptyTitle')}
      description={t('assistant.emptyBody')}
      icon="chatbubbles-outline"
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
            <DisclaimerBanner text={t('assistant.disclaimer')} />
            <Button
              title={t('assistant.newChat')}
              onPress={() => pushOnce('/assistant/new')}
              fullWidth
            />
            {errorKey ? <Notice tone="error" message={t(errorKey)} /> : null}
          </View>
        }
        ListEmptyComponent={empty}
        ListFooterComponent={
          data.length > 1 ? (
            <Button
              title={t('assistant.deleteAll')}
              variant="outline"
              onPress={confirmDeleteAll}
              loading={removeAll.isPending}
              fullWidth
            />
          ) : undefined
        }
        renderItem={({ item }) => {
          const title = item.title?.trim() || t('assistant.untitled');
          return (
            <View style={styles.cell}>
            <Card>
              <View style={styles.row}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('assistant.openLabel', { title })}
                  onPress={() => pushOnce(`/assistant/${item.id}`)}
                  style={({ pressed }) => [styles.main, pressed ? styles.pressed : undefined]}
                >
                  <Text variant="label">{title}</Text>
                  <Text secondary variant="caption">
                    {formatDateTime(item.updated_at, locale)}
                  </Text>
                </Pressable>
                <IconButton
                  name="trash-outline"
                  color={colors.error}
                  label={t('assistant.deleteLabel', { title })}
                  disabled={remove.isPending || removeAll.isPending}
                  onPress={() => confirmDelete(item)}
                />
              </View>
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
  main: { flex: 1, minWidth: 0, gap: spacing.xs, justifyContent: 'center', minHeight: 48 },
  pressed: { opacity: 0.85 },
});
