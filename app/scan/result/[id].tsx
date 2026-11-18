import { ScrollView, StyleSheet, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Screen } from '@/src/components/ui/Screen';
import { Text } from '@/src/components/ui/Text';
import { Loading } from '@/src/components/ui/Loading';
import { DisclaimerBanner } from '@/src/components/ui/DisclaimerBanner';
import { AssessmentBadge } from '@/src/components/scan/AssessmentBadge';
import { Card } from '@/src/components/ui/Card';
import { useScanResult } from '@/src/hooks/useScans';
import { useScanSessionStore } from '@/src/store/scanSessionStore';
import { analyzePlantResponseSchema } from '@/src/schemas/aiResult';
import { SCAN_RESULT_FOOTER } from '@/src/constants/disclaimer';
import { spacing } from '@/src/theme';

export default function ScanResultScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const sessionResult = useScanSessionStore((s) => s.lastResult);
  const dbResult = useScanResult(id && !id.startsWith('demo-') ? id : undefined);

  if (id?.startsWith('demo-') && sessionResult) {
    return <ResultBody analysis={sessionResult.analysis} isDemo={sessionResult.isDemo} title={t('scan.resultTitle')} />;
  }

  if (dbResult.isLoading) {
    return <Loading />;
  }

  const payload = dbResult.data?.payload;
  const parsed = payload ? analyzePlantResponseSchema.safeParse(payload) : null;

  if (sessionResult && sessionResult.scanId === id) {
    return <ResultBody analysis={sessionResult.analysis} isDemo={sessionResult.isDemo} title={t('scan.resultTitle')} />;
  }

  if (!parsed?.success) {
    return (
      <Screen>
        <Text>Result not found or still processing.</Text>
      </Screen>
    );
  }

  return <ResultBody analysis={parsed.data} isDemo={false} title={t('scan.resultTitle')} />;
}

function ResultBody({
  analysis,
  isDemo,
  title,
}: {
  analysis: import('@/src/types/ai').AnalyzePlantResponse;
  isDemo?: boolean;
  title: string;
}) {
  return (
    <Screen padded={false}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text variant="title" accessibilityRole="header">
          {title}
        </Text>

        {isDemo ? (
          <Text variant="label" style={styles.demo}>
            Demo — not real AI analysis
          </Text>
        ) : null}

        <AssessmentBadge status={analysis.assessmentStatus} />

        {analysis.plantName ? (
          <Text variant="subtitle" style={styles.plantName}>
            {analysis.plantName}
          </Text>
        ) : null}

        <DisclaimerBanner text={analysis.disclaimer} demo={isDemo} />

        <Card>
          <Text variant="label">Educational notes</Text>
          <Text secondary style={styles.blockText}>
            {analysis.educationalNotes}
          </Text>
        </Card>

        {analysis.issues.length > 0 ? (
          <View style={styles.section}>
            <Text variant="subtitle">Possible issues</Text>
            {analysis.issues.map((issue) => (
              <Card key={issue.name}>
                <Text variant="label">{issue.name}</Text>
                <Text secondary>{issue.description}</Text>
                {issue.severityHint ? (
                  <Text variant="caption">Severity hint: {issue.severityHint}</Text>
                ) : null}
              </Card>
            ))}
          </View>
        ) : null}

        {analysis.careSuggestions.length > 0 ? (
          <View style={styles.section}>
            <Text variant="subtitle">Care suggestions</Text>
            {analysis.careSuggestions.map((tip) => (
              <Text key={tip} secondary>
                • {tip}
              </Text>
            ))}
          </View>
        ) : null}

        <Text variant="caption" secondary>
          {SCAN_RESULT_FOOTER}
        </Text>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxxl },
  demo: { color: '#F59E0B' },
  plantName: { marginTop: spacing.sm },
  blockText: { marginTop: spacing.xs },
  section: { gap: spacing.md },
});