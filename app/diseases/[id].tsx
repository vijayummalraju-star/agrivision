import { StyleSheet, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { DisclaimerBanner } from '@/src/components/ui/DisclaimerBanner';
import { EmptyState } from '@/src/components/ui/EmptyState';
import { ErrorState } from '@/src/components/ui/ErrorState';
import { Loading } from '@/src/components/ui/Loading';
import { Notice } from '@/src/components/ui/Notice';
import { Screen } from '@/src/components/ui/Screen';
import { Text } from '@/src/components/ui/Text';
import { isCropKey } from '@/src/constants/crops';
import { useDisease } from '@/src/hooks/useDiseases';
import { useLocale } from '@/src/hooks/useLocale';
import { localizeDisease } from '@/src/i18n/diseaseText';
import { parseDiseaseSources } from '@/src/services/diseases';
import { spacing } from '@/src/theme';
import { errorMessageKey } from '@/src/utils/errors';
import { formatDate } from '@/src/utils/format';

export default function DiseaseDetailScreen() {
  const { t } = useTranslation();
  const locale = useLocale();
  const { id } = useLocalSearchParams<{ id: string }>();
  const library = useDisease(id);

  if (library.isLoading) return <Loading />;
  if (library.isError) {
    return (
      <Screen>
        <ErrorState
          message={t(errorMessageKey(library.error, 'errors.loadFailed'))}
          onRetry={() => void library.refetch()}
          retrying={library.isFetching}
        />
      </Screen>
    );
  }
  if (!library.disease) {
    return (
      <Screen>
        <EmptyState title={t('diseases.notFound')} icon="search-outline" />
      </Screen>
    );
  }

  const disease = localizeDisease(library.disease, locale);
  const crops = disease.crops_affected
    .map((crop) => (isCropKey(crop) ? t(`crops.${crop}`) : crop))
    .join(', ');
  const sources = parseDiseaseSources(disease.sources);

  return (
    <Screen scroll>
      <View>
        <Text variant="title">{disease.common_name}</Text>
        {disease.scientific_name ? (
          <Text secondary style={styles.italic}>
            {disease.scientific_name}
          </Text>
        ) : null}
      </View>

      {library.data?.fromCache ? (
        <Notice
          message={t('diseases.offlineCopy', { date: formatDate(library.data.savedAt, locale) })}
        />
      ) : null}

      {locale !== 'en' ? (
        <Text secondary variant="caption">
          {t('diseases.translationNote')}
        </Text>
      ) : null}

      {disease.category ? (
        <Section title={t('diseases.category')} body={t(`diseaseCategories.${disease.category}`)} />
      ) : null}
      {crops ? <Section title={t('diseases.crops')} body={crops} /> : null}
      <Section title={t('diseases.symptoms')} body={disease.symptoms} />
      {disease.prevention ? <Section title={t('diseases.prevention')} body={disease.prevention} /> : null}
      {disease.management_cultural ? (
        <Section title={t('diseases.management')} body={disease.management_cultural} />
      ) : null}
      {disease.management_chemical ? (
        <View style={styles.section}>
          <Text variant="subtitle">{t('diseases.chemical')}</Text>
          <Text style={styles.source}>{disease.management_chemical}</Text>
          <Notice tone="warning" message={t('diseases.chemicalCaution')} />
        </View>
      ) : null}

      {sources.length > 0 ? (
        <View style={styles.section}>
          <Text variant="subtitle">{t('diseases.sources')}</Text>
          {sources.map((source, index) => (
            <Text key={`${index}-${source.authority}`} variant="bodySmall" style={styles.source}>
              • {source.authority}
              {source.note ? ` – ${source.note}` : ''}
            </Text>
          ))}
        </View>
      ) : null}

      <DisclaimerBanner />
    </Screen>
  );
}

function Section({ title, body }: { title: string; body: string }) {
  return (
    <View style={styles.section}>
      <Text variant="subtitle">{title}</Text>
      <Text style={styles.source}>{body}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.xs },
  italic: { fontStyle: 'italic' },
  source: { flexShrink: 1 },
});
