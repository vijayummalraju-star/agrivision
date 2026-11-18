import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '@/src/components/ui/Text';
import { EDUCATIONAL_DISCLAIMER } from '@/src/constants/disclaimer';
import { radius, spacing } from '@/src/theme';
import { useTheme } from '@/src/hooks/useTheme';

type Props = { text?: string; demo?: boolean };

export function DisclaimerBanner({ text = EDUCATIONAL_DISCLAIMER, demo }: Props) {
  const { colors } = useTheme();
  return (
    <View
      accessibilityRole="text"
      style={[styles.banner, { backgroundColor: colors.primaryLight, borderColor: colors.primary }]}
    >
      <Ionicons name="information-circle" size={22} color={colors.primaryDark} />
      <View style={styles.copy}>
        {demo ? (
          <Text variant="label" style={{ color: colors.warning }}>
            Demo — not real AI analysis
          </Text>
        ) : null}
        <Text variant="bodySmall" style={{ color: colors.primaryDark }}>
          {text}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  copy: { flex: 1, gap: spacing.xs },
});