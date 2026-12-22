import { useTranslation } from 'react-i18next';
import { Card } from '@/src/components/ui/Card';
import { Text } from '@/src/components/ui/Text';
import { isCropKey } from '@/src/constants/crops';
import { useLocale } from '@/src/hooks/useLocale';
import { localizeDisease } from '@/src/i18n/diseaseText';
import type { Disease } from '@/src/types/database';

type Props = { disease: Disease; onPress?: () => void };

export function DiseaseCard({ disease, onPress }: Props) {
  const { t } = useTranslation();
  const text = localizeDisease(disease, useLocale());
  const crops = disease.crops_affected
    .map((crop) => (isCropKey(crop) ? t(`crops.${crop}`) : crop))
    .join(', ');
  const meta = [disease.category ? t(`diseaseCategories.${disease.category}`) : null, crops]
    .filter(Boolean)
    .join(' · ');

  return (
    <Card onPress={onPress} accessibilityLabel={text.common_name}>
      <Text variant="subtitle">{text.common_name}</Text>
      {meta ? (
        <Text secondary variant="caption">
          {meta}
        </Text>
      ) : null}
      <Text secondary variant="bodySmall" numberOfLines={2}>
        {text.symptoms}
      </Text>
    </Card>
  );
}
