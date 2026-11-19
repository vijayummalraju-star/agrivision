import { useTranslation } from 'react-i18next';
import { Card } from '@/src/components/ui/Card';
import { Text } from '@/src/components/ui/Text';
import { useLocale } from '@/src/hooks/useLocale';
import type { Plant } from '@/src/types/database';
import { cropKeyFromValue, formatDate } from '@/src/utils/format';

type Props = {
  plant: Plant;
  onPress?: () => void;
};

export function PlantCard({ plant, onPress }: Props) {
  const { t } = useTranslation();
  const locale = useLocale();
  const cropKey = cropKeyFromValue(plant.crop_type);
  const details = [cropKey ? t(`crops.${cropKey}`) : null, plant.species].filter(Boolean).join(' · ');

  return (
    <Card onPress={onPress} accessibilityLabel={t('plants.openLabel', { name: plant.name })}>
      <Text variant="subtitle">{plant.name}</Text>
      {details ? (
        <Text secondary variant="bodySmall">
          {details}
        </Text>
      ) : null}
      {plant.planting_date ? (
        <Text secondary variant="caption">
          {t('plants.plantedOn', { date: formatDate(plant.planting_date, locale) })}
        </Text>
      ) : null}
    </Card>
  );
}
