import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Text } from '@/src/components/ui/Text';
import { spacing } from '@/src/theme';
import { useTheme } from '@/src/hooks/useTheme';

type Props = { message?: string };

export function Loading({ message }: Props) {
  const { colors } = useTheme();
  return (
    <View style={styles.wrap} accessibilityRole="progressbar">
      <ActivityIndicator size="large" color={colors.primary} />
      {message ? (
        <Text secondary style={styles.msg}>
          {message}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md },
  msg: { textAlign: 'center' },
});