import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Text } from '@/src/components/ui/Text';
import { radius, spacing } from '@/src/theme';
import { useTheme } from '@/src/hooks/useTheme';
import type { AssessmentStatus } from '@/src/types/ai';

/** `failed` and `pending` describe the scan itself, not the plant. */
export type BadgeStatus = AssessmentStatus | 'failed' | 'pending';

type Props = {
  status: BadgeStatus;
  /** Overrides the label when a result is shown in another language. */
  label?: string;
};

/** Plain-language outcome of a scan. It never shows a confidence figure. */
export function AssessmentBadge({ status, label }: Props) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const tone =
    status === 'healthy'
      ? colors.primary
      : status === 'possible_issue'
        ? colors.warning
        : status === 'failed'
          ? colors.error
          : colors.textSecondary;

  return (
    <View style={[styles.badge, { borderColor: tone, backgroundColor: colors.surface }]}>
      <View style={[styles.dot, { backgroundColor: tone }]} />
      <Text variant="label" style={styles.label}>
        {label ?? t(`assessment.${status}`)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.full,
    borderWidth: 1,
    maxWidth: '100%',
    flexShrink: 1,
  },
  label: { flexShrink: 1, minWidth: 0 },
  dot: { width: 8, height: 8, borderRadius: 4 },
});
