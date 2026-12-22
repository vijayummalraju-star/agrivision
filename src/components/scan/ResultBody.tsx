import { StyleSheet, View } from 'react-native';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { AssessmentBadge } from '@/src/components/scan/AssessmentBadge';
import { Card } from '@/src/components/ui/Card';
import { DisclaimerBanner } from '@/src/components/ui/DisclaimerBanner';
import { Notice } from '@/src/components/ui/Notice';
import { Text } from '@/src/components/ui/Text';
import { spacing } from '@/src/theme';
import type { LocaleCode } from '@/src/store/settingsStore';
import type { AnalyzePlantResponse } from '@/src/types/ai';

type Props = {
  analysis: AnalyzePlantResponse;
  /** Language of the headings; the app language when not set. */
  locale?: LocaleCode;
};

function BulletList({ items }: { items: string[] }) {
  return (
    <View style={styles.list}>
      {items.map((item, index) => (
        <View key={`${index}-${item}`} style={styles.bullet}>
          <Text secondary>•</Text>
          <Text style={styles.bulletText}>{item}</Text>
        </View>
      ))}
    </View>
  );
}

/**
 * The educational content of one scan result. Only what the analysis contains
 * is shown: there is no confidence figure and nothing is added on the device.
 */
export function ResultBody({ analysis, locale }: Props) {
  const { t: appT, i18n } = useTranslation();
  const t: TFunction = locale ? i18n.getFixedT(locale) : appT;
  const symptoms = analysis.visibleSymptoms ?? [];

  return (
    <View style={styles.wrap}>
      <View style={styles.header}>
        <Text variant="title">{analysis.plantName ?? t('result.unknownPlant')}</Text>
        <AssessmentBadge
          status={analysis.assessmentStatus}
          label={t(`assessment.${analysis.assessmentStatus}`)}
        />
        <Text secondary variant="bodySmall">
          {t(`result.statusHelp.${analysis.assessmentStatus}`)}
        </Text>
      </View>

      {analysis.imageQuality === 'poor' || analysis.imageQuality === 'fair' ? (
        <Notice tone="warning" message={t(`result.imageQuality.${analysis.imageQuality}`)} />
      ) : null}

      {analysis.consultExpert ? (
        <Notice tone="warning" title={t('result.consultTitle')} message={t('result.consultBody')} />
      ) : null}

      {analysis.uncertaintyNote ? (
        <Notice title={t('result.uncertaintyTitle')} message={analysis.uncertaintyNote} />
      ) : null}

      {symptoms.length > 0 ? (
        <View style={styles.section}>
          <Text variant="subtitle">{t('result.symptomsTitle')}</Text>
          <BulletList items={symptoms} />
        </View>
      ) : null}

      {analysis.issues.length > 0 ? (
        <View style={styles.section}>
          <Text variant="subtitle">{t('result.issuesTitle')}</Text>
          {analysis.issues.map((issue, index) => (
            <Card key={`${index}-${issue.name}`}>
              <Text variant="label">{issue.name}</Text>
              <Text>{issue.description}</Text>
              {issue.severityHint && issue.severityHint !== 'unknown' ? (
                <Text secondary variant="bodySmall">
                  {t('result.severity', { level: t(`result.severityLevels.${issue.severityHint}`) })}
                </Text>
              ) : null}
              {issue.possibleCauses && issue.possibleCauses.length > 0 ? (
                <View style={styles.causes}>
                  <Text variant="label">{t('result.causesTitle')}</Text>
                  <BulletList items={issue.possibleCauses} />
                </View>
              ) : null}
            </Card>
          ))}
        </View>
      ) : null}

      {analysis.educationalNotes ? (
        <View style={styles.section}>
          <Text variant="subtitle">{t('result.notesTitle')}</Text>
          <Text>{analysis.educationalNotes}</Text>
        </View>
      ) : null}

      {analysis.careSuggestions.length > 0 ? (
        <View style={styles.section}>
          <Text variant="subtitle">{t('result.careTitle')}</Text>
          <BulletList items={analysis.careSuggestions} />
        </View>
      ) : null}

      {analysis.sourcesSuggested.length > 0 ? (
        <View style={styles.section}>
          <Text variant="subtitle">{t('result.sourcesTitle')}</Text>
          <Text secondary variant="caption">
            {t('result.sourcesNote')}
          </Text>
          <BulletList items={analysis.sourcesSuggested} />
        </View>
      ) : null}

      <DisclaimerBanner text={analysis.disclaimer || t('disclaimer.educational')} />
      <Text secondary variant="caption">
        {t('disclaimer.resultFooter')}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.lg },
  header: { gap: spacing.sm },
  section: { gap: spacing.sm },
  causes: { gap: spacing.xs, marginTop: spacing.sm },
  list: { gap: spacing.xs },
  bullet: { flexDirection: 'row', gap: spacing.sm },
  bulletText: { flex: 1, flexShrink: 1, minWidth: 0 },
});
