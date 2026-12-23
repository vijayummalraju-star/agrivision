import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Card } from '@/src/components/ui/Card';
import { SectionHeader } from '@/src/components/ui/SectionHeader';
import { Text } from '@/src/components/ui/Text';
import { cropCalendar, daysSincePlanting, stageForDay } from '@/src/constants/cropCalendar';
import { spacing } from '@/src/theme';
import { cropKeyFromValue } from '@/src/utils/format';

type Props = { cropType: string | null; plantingDate: string | null };

/** Typical stages of the crop, counted from the planting date of this plant. */
export function CropCalendar({ cropType, plantingDate }: Props) {
  const { t } = useTranslation();
  const [now] = useState(() => new Date());
  const calendar = cropCalendar(cropKeyFromValue(cropType));
  if (!calendar) return null;

  const day = plantingDate ? daysSincePlanting(plantingDate, now) : null;
  const current = day === null ? null : stageForDay(calendar.stages, day);
  const status =
    day === null
      ? t('calendar.noDate')
      : day < 0
        ? t('calendar.notPlanted')
        : current
          ? t('calendar.day', { day })
          : t('calendar.finished');

  return (
    <View style={styles.wrap}>
      <SectionHeader title={t('calendar.title')} />
      <Text secondary variant="bodySmall">
        {t(`calendar.countedFrom.${calendar.countedFrom}`)}
      </Text>
      <Text>{status}</Text>
      {calendar.stages.map((stage) => {
        const active = stage === current;
        return (
          <Card key={stage.key}>
            {active ? <Text variant="caption">{t('calendar.now')}</Text> : null}
            <Text variant={active ? 'subtitle' : 'label'}>{t(`calendar.stages.${stage.key}.name`)}</Text>
            <Text secondary variant="caption">
              {t('calendar.range', { from: stage.fromDay, to: stage.toDay })}
            </Text>
            {active ? <Text variant="bodySmall">{t(`calendar.stages.${stage.key}.check`)}</Text> : null}
          </Card>
        );
      })}
      <Text secondary variant="caption">
        {t('calendar.note')}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({ wrap: { gap: spacing.sm } });
