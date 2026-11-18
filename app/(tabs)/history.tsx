import { router } from 'expo-router';
import { FlatList, StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Screen } from '@/src/components/ui/Screen';
import { Text } from '@/src/components/ui/Text';
import { Card } from '@/src/components/ui/Card';
import { Loading } from '@/src/components/ui/Loading';
import { EmptyState } from '@/src/components/ui/EmptyState';
import { useScans } from '@/src/hooks/useScans';
import { spacing } from '@/src/theme';

export default function HistoryTab() {
  const { t } = useTranslation();
  const scans = useScans();

  if (scans.isLoading) {
    return <Loading />;
  }

  const data = scans.data ?? [];

  return (
    <Screen padded={false}>
      <FlatList
        contentContainerStyle={styles.list}
        data={data}
        keyExtractor={(item) => item.id}
        ListEmptyComponent={<EmptyState title={t('history.empty')} actionLabel={t('tabs.scan')} onAction={() => router.push('/scan/capture')} icon="time-outline" />}
        renderItem={({ item }) => (
          <Card onPress={() => router.push(`/scan/result/${item.id}`)}>
            <Text variant="label">{new Date(item.created_at).toLocaleString()}</Text>
            <Text secondary variant="bodySmall">
              {item.status}
            </Text>
          </Card>
        )}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { padding: spacing.lg, gap: spacing.md, flexGrow: 1 },
});