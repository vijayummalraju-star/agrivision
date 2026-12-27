import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Text } from '@/src/components/ui/Text';
import { useReducedMotion } from '@/src/hooks/useReducedMotion';
import { spacing } from '@/src/theme';
import { useTheme } from '@/src/hooks/useTheme';

type Props = { message?: string };

export function Loading({ message }: Props) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const label = message ?? t('common.loading');
  return (
    <View
      style={[styles.wrap, { backgroundColor: colors.background }]}
      accessibilityRole="progressbar"
      accessibilityLabel={label}
    >
      <ActivityIndicator animating={reduced === false} size="large" color={colors.primary} />
      {message || reduced === true ? (
        <Text secondary style={styles.msg}>
          {label}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md, padding: spacing.lg },
  msg: { textAlign: 'center' },
});
