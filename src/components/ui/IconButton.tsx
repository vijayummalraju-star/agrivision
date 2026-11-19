import { Pressable, PressableProps, StyleProp, StyleSheet, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { iconSize, minTouchTarget, radius } from '@/src/theme';
import { useTheme } from '@/src/hooks/useTheme';

type Props = Omit<PressableProps, 'style'> & {
  name: keyof typeof Ionicons.glyphMap;
  size?: number;
  /** Required: icon buttons have no visible text for screen readers. */
  label: string;
  color?: string;
  style?: StyleProp<ViewStyle>;
};

export function IconButton({ name, size = iconSize.lg, label, color, style, disabled, ...rest }: Props) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: Boolean(disabled) }}
      disabled={disabled}
      style={({ pressed }) => [
        styles.btn,
        pressed ? styles.pressed : undefined,
        disabled ? styles.disabled : undefined,
        style,
      ]}
      {...rest}
    >
      <Ionicons name={name} size={size} color={color ?? colors.primary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: {
    minWidth: minTouchTarget,
    minHeight: minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.full,
  },
  pressed: { opacity: 0.7 },
  disabled: { opacity: 0.4 },
});
