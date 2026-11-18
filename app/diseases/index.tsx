import { useState } from 'react';
import { router } from 'expo-router';
import { FlatList, StyleSheet } from 'react-native';
import { Screen } from '@/src/components/ui/Screen';
import { TextInput } from '@/src/components/ui/TextInput';
import { Loading } from '@/src/components/ui/Loading';
import { EmptyState } from '@/src/components/ui/EmptyState';
import { DiseaseCard } from '@/src/components/diseases/DiseaseCard';
import { DisclaimerBanner } from '@/src/components/ui/DisclaimerBanner';
import { useDiseases } from '@/src/hooks/useDiseases';
import { spacing } from '@/src/theme';

export default function DiseasesScreen() {
  const [search, setSearch] = useState('');
  const diseases = useDiseases(search);

  return (
    <Screen padded={false}>
      <FlatList
        contentContainerStyle={styles.list}
        data={diseases.data ?? []}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={
          <>
            <DisclaimerBanner />
            <TextInput placeholder="Search diseases" value={search} onChangeText={setSearch} style={styles.search} />
          </>
        }
        ListEmptyComponent={
          diseases.isLoading ? <Loading /> : <EmptyState title="No diseases found" icon="medkit-outline" />
        }
        renderItem={({ item }) => (
          <DiseaseCard disease={item} onPress={() => router.push(`/diseases/${item.id}`)} />
        )}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { padding: spacing.lg, gap: spacing.md },
  search: { marginVertical: spacing.md },
});