import { Pressable, StyleSheet } from 'react-native';
import { Text } from '@/src/components/ui/Text';
import { useTheme } from '@/src/hooks/useTheme';
import { minTouchTarget, radius, spacing } from '@/src/theme';

type Props = {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  disabled?: boolean;
  /** `radio` inside a ChipGroup. Standalone chips stay buttons. */
  accessibilityRole?: 'button' | 'radio';
};

/** Selectable pill used for filters and single-choice options. */
export function Chip({
  label,
  selected = false,
  onPress,
  disabled,
  accessibilityRole = 'button',
}: Props) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole={accessibilityRole}
      accessibilityLabel={label}
      accessibilityState={
        accessibilityRole === 'radio'
          ? { checked: selected, disabled: Boolean(disabled) }
          : { selected, disabled: Boolean(disabled) }
      }
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        {
          backgroundColor: selected ? colors.primaryLight : colors.surface,
          borderColor: selected ? colors.primary : colors.borderStrong,
        },
        pressed ? styles.pressed : undefined,
        disabled ? styles.disabled : undefined,
      ]}
    >
      <Text
        variant="bodySmall"
        style={{
          color: selected ? colors.onPrimaryLight : colors.text,
          fontWeight: selected ? '600' : '400',
          flexShrink: 1,
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: minTouchTarget,
    maxWidth: '100%',
    flexShrink: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  pressed: { opacity: 0.8 },
  disabled: { opacity: 0.5 },
});
