import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { pushOnce } from '@/src/components/navigation/pushOnce';
import { Button } from '@/src/components/ui/Button';
import { LinkText } from '@/src/components/ui/LinkText';
import { Text } from '@/src/components/ui/Text';
import { cropEnglishName } from '@/src/constants/crops';
import { useDiseaseLibrary } from '@/src/hooks/useDiseases';
import { useLocale } from '@/src/hooks/useLocale';
import { cropInText, findRelatedDiseases, localizeDisease } from '@/src/services/diseases';
import { spacing } from '@/src/theme';
import type { AnalyzePlantResponse } from '@/src/types/ai';
import type { Disease } from '@/src/types/database';
import { cropKeyFromValue } from '@/src/utils/format';

type Props = {
  analysis: AnalyzePlantResponse;
  plantId?: string | null;
  cropType?: string | null;
};

/** What the user can do after reading a real (not demo) result. */
export function ResultNextSteps({ analysis, plantId, cropType }: Props) {
  const { t } = useTranslation();
  const locale = useLocale();
  const library = useDiseaseLibrary();
  if (analysis.assessmentStatus === 'not_a_plant') return null;

  const crop = cropKeyFromValue(cropType) ?? cropInText(analysis.plantName);
  const related = new Map<string, Disease>();
  for (const issue of analysis.issues) {
    for (const disease of findRelatedDiseases(issue.name, library.data?.diseases ?? [], crop)) {
      related.set(disease.id, disease);
    }
  }
  const firstIssue = analysis.issues[0]?.name;

  return (
    <View style={styles.wrap}>
      <Text variant="subtitle">{t('result.nextTitle')}</Text>

      {related.size > 0 ? (
        <View>
          <Text variant="label">{t('result.relatedTitle')}</Text>
          <Text secondary variant="caption">
            {t('result.relatedNote')}
          </Text>
          {[...related.values()].slice(0, 3).map((disease) => (
            <LinkText
              key={disease.id}
              label={localizeDisease(disease, locale).disease.common_name}
              onPress={() => pushOnce(`/diseases/${disease.id}`)}
            />
          ))}
        </View>
      ) : analysis.issues.length > 0 ? (
        <Button
          title={t('home.browseLibrary')}
          variant="outline"
          onPress={() => pushOnce({ pathname: '/diseases', params: crop ? { crop } : {} })}
          fullWidth
        />
      ) : null}

      <Button
        title={t('result.askAssistant')}
        variant="outline"
        onPress={() =>
          pushOnce({
            pathname: '/assistant/[id]',
            params: {
              id: 'new',
              ...(analysis.plantName ? { plantName: analysis.plantName.slice(0, 200) } : {}),
              ...(crop ? { crop: cropEnglishName(crop) } : {}),
              ...(firstIssue ? { issue: firstIssue.slice(0, 200) } : {}),
            },
          })
        }
        fullWidth
      />
      <Button
        title={t('result.remindRescan')}
        variant="outline"
        onPress={() =>
          pushOnce({
            pathname: '/reminders/new',
            params: { kind: 'rescan', days: '5', ...(plantId ? { plantId } : {}) },
          })
        }
        fullWidth
      />
      {analysis.consultExpert || analysis.assessmentStatus === 'possible_issue' ? (
        <Button
          title={t('experts.find')}
          variant="outline"
          onPress={() => pushOnce('/experts')}
          fullWidth
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({ wrap: { gap: spacing.md } });
