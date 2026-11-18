import { StyleSheet, View } from 'react-native';
import { Text } from '@/src/components/ui/Text';
import { radius, spacing } from '@/src/theme';
import { useTheme } from '@/src/hooks/useTheme';
import type { AssessmentStatus } from '@/src/types/ai';

const labels: Record<AssessmentStatus, string> = {
  healthy: 'Looks healthy',
  possible_issue: 'Possible issue',
  uncertain: 'Uncertain — recheck',
  not_a_plant: 'Not a plant photo',
};

type Props = { status: AssessmentStatus };

export function AssessmentBadge({ status }: Props) {
  const { colors } = useTheme();
  const tone =
    status === 'healthy'
      ? colors.accent
      : status === 'possible_issue'
        ? colors.warning
        : status === 'not_a_plant'
          ? colors.textSecondary
          : colors.primary;

  return (
    <View style={[styles.badge, { backgroundColor: `${tone}22`, borderColor: tone }]}>
      <Text variant="label" style={{ color: tone }}>
        {labels[status]}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.full,
    borderWidth: 1,
  },
});