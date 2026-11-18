import { Pressable, PressableProps, StyleProp, StyleSheet, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { hitSlop, radius, spacing } from '@/src/theme';
import { useTheme } from '@/src/hooks/useTheme';

type Props = PressableProps & {
  name: keyof typeof Ionicons.glyphMap;
  size?: number;
  label: string;
  color?: string;
};

export function IconButton({ name, size = 24, label, color, style, ...rest }: Props) {
  const { colors } = useTheme();
  const baseStyle = style as StyleProp<ViewStyle>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={hitSlop}
      style={({ pressed }) =>
        StyleSheet.flatten([styles.btn, pressed ? styles.pressed : undefined, baseStyle])
      }
      {...rest}
    >
      <Ionicons name={name} size={size} color={color ?? colors.primary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: {
    padding: spacing.sm,
    borderRadius: radius.full,
  },
  pressed: { opacity: 0.7 },
});