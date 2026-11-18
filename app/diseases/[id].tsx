import { ScrollView, StyleSheet, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Screen } from '@/src/components/ui/Screen';
import { Text } from '@/src/components/ui/Text';
import { Loading } from '@/src/components/ui/Loading';
import { DisclaimerBanner } from '@/src/components/ui/DisclaimerBanner';
import { useDisease } from '@/src/hooks/useDiseases';
import { spacing } from '@/src/theme';

export default function DiseaseDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const disease = useDisease(id);

  if (disease.isLoading) return <Loading />;
  if (!disease.data) {
    return (
      <Screen>
        <Text>Not found</Text>
      </Screen>
    );
  }

  const d = disease.data;

  return (
    <Screen padded={false}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text variant="title">{d.common_name}</Text>
        {d.scientific_name ? <Text secondary>{d.scientific_name}</Text> : null}
        <DisclaimerBanner />
        <Section title="Symptoms" body={d.symptoms} />
        {d.management_cultural ? <Section title="Cultural management" body={d.management_cultural} /> : null}
        {d.management_chemical ? <Section title="Chemical notes" body={d.management_chemical} /> : null}
        {d.prevention ? <Section title="Prevention" body={d.prevention} /> : null}
      </ScrollView>
    </Screen>
  );
}

function Section({ title, body }: { title: string; body: string }) {
  return (
    <View style={styles.section}>
      <Text variant="subtitle">{title}</Text>
      <Text secondary>{body}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxxl },
  section: { gap: spacing.xs },
});