import { router } from 'expo-router';
import { FlatList, StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Screen } from '@/src/components/ui/Screen';
import { Button } from '@/src/components/ui/Button';
import { Loading } from '@/src/components/ui/Loading';
import { EmptyState } from '@/src/components/ui/EmptyState';
import { PlantCard } from '@/src/components/plants/PlantCard';
import { usePlants } from '@/src/hooks/usePlants';
import { spacing } from '@/src/theme';

export default function PlantsTab() {
  const { t } = useTranslation();
  const plants = usePlants();

  if (plants.isLoading) {
    return <Loading />;
  }

  const data = plants.data ?? [];

  return (
    <Screen padded={false}>
      <FlatList
        contentContainerStyle={styles.list}
        data={data}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={<Button title={t('plants.add')} onPress={() => router.push('/plants/new')} fullWidth />}
        ListEmptyComponent={
          <EmptyState title={t('plants.empty')} actionLabel={t('plants.add')} onAction={() => router.push('/plants/new')} />
        }
        ItemSeparatorComponent={() => <></>}
        renderItem={({ item }) => (
          <PlantCard plant={item} onPress={() => router.push(`/plants/${item.id}`)} />
        )}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { padding: spacing.lg, gap: spacing.md, flexGrow: 1 },
});