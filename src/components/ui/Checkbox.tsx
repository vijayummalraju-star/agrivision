import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '@/src/components/ui/Text';
import { useTheme } from '@/src/hooks/useTheme';
import { iconSize, minTouchTarget, radius, spacing } from '@/src/theme';

type Props = {
  checked: boolean;
  onChange: (value: boolean) => void;
  /** Read by screen readers. */
  label: string;
  /** Shown next to the box; defaults to `label`. May contain links. */
  children?: ReactNode;
  error?: string;
};

export function Checkbox({ checked, onChange, label, children, error }: Props) {
  const { colors } = useTheme();
  return (
    <View style={styles.wrap}>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityLabel={label}
        accessibilityHint={error}
        accessibilityState={{ checked }}
        onPress={() => onChange(!checked)}
        style={styles.row}
      >
        <View
          style={[
            styles.box,
            {
              borderColor: error ? colors.error : checked ? colors.primaryButton : colors.borderStrong,
              backgroundColor: checked ? colors.primaryButton : colors.inputBackground,
            },
          ]}
        >
          {checked ? <Ionicons name="checkmark" size={iconSize.md} color={colors.onPrimary} /> : null}
        </View>
        <View style={styles.content}>{children ?? <Text variant="bodySmall">{label}</Text>}</View>
      </Pressable>
      {error ? (
        <Text variant="error" accessibilityRole="alert">
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.xs },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    minHeight: minTouchTarget,
    paddingVertical: spacing.sm,
  },
  box: {
    width: 24,
    height: 24,
    marginTop: 2,
    borderRadius: radius.sm,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: { flex: 1, minWidth: 0 },
});
