import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AssessmentBadge, type BadgeStatus } from '@/src/components/scan/AssessmentBadge';
import { Card } from '@/src/components/ui/Card';
import { IconButton } from '@/src/components/ui/IconButton';
import { Text } from '@/src/components/ui/Text';
import { useLocale } from '@/src/hooks/useLocale';
import { useTheme } from '@/src/hooks/useTheme';
import { spacing } from '@/src/theme';
import type { ScanSummary } from '@/src/types/database';
import { cropKeyFromValue, formatDateTime } from '@/src/utils/format';

type Props = {
  scan: ScanSummary;
  onPress: () => void;
  onDelete?: () => void;
};

export function scanBadgeStatus(scan: ScanSummary): BadgeStatus {
  if (scan.status === 'failed') return 'failed';
  if (scan.status === 'completed' && scan.assessment_status) return scan.assessment_status;
  return 'pending';
}

/** One row in History, Home and the plant page. */
export function ScanCard({ scan, onPress, onDelete }: Props) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const locale = useLocale();
  const cropKey = cropKeyFromValue(scan.crop_type);
  const title =
    scan.plant_name ?? (cropKey ? t(`crops.${cropKey}`) : scan.crop_type) ?? t('history.untitledScan');
  const date = formatDateTime(scan.created_at, locale);

  return (
    <Card onPress={onPress} accessibilityLabel={t('history.openLabel', { title, date })}>
      <View style={styles.row}>
        <View style={styles.main}>
          <Text variant="subtitle">
            {title}
          </Text>
          <Text secondary variant="caption">
            {date}
          </Text>
        </View>
        {onDelete ? (
          <IconButton
            name="trash-outline"
            label={t('history.deleteLabel', { title })}
            color={colors.error}
            onPress={onDelete}
          />
        ) : null}
      </View>
      <AssessmentBadge status={scanBadgeStatus(scan)} />
      {scan.summary ? (
        <Text secondary variant="bodySmall" numberOfLines={2}>
          {scan.summary}
        </Text>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  main: { flex: 1, minWidth: 0, gap: spacing.xs },
});
