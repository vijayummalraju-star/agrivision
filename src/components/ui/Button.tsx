import {
  ActivityIndicator,
  Pressable,
  PressableProps,
  StyleSheet,
  ViewStyle,
} from 'react-native';
import { Text } from '@/src/components/ui/Text';
import { radius, spacing } from '@/src/theme';
import { useTheme } from '@/src/hooks/useTheme';

type Variant = 'primary' | 'secondary' | 'outline' | 'danger';

type Props = PressableProps & {
  title: string;
  loading?: boolean;
  variant?: Variant;
  fullWidth?: boolean;
};

export function Button({
  title,
  loading,
  variant = 'primary',
  fullWidth,
  disabled,
  style,
  ...rest
}: Props) {
  const { colors } = useTheme();
  const isDisabled = disabled || loading;

  const containerStyle: ViewStyle = {
    ...styles.base,
    ...(fullWidth ? styles.full : {}),
    ...(variant === 'primary' ? { backgroundColor: colors.primary } : {}),
    ...(variant === 'secondary' ? { backgroundColor: colors.primaryLight } : {}),
    ...(variant === 'outline'
      ? { backgroundColor: 'transparent', borderWidth: 1, borderColor: colors.primary }
      : {}),
    ...(variant === 'danger' ? { backgroundColor: colors.error } : {}),
    ...(isDisabled ? styles.disabled : {}),
  };

  const labelColor =
    variant === 'secondary'
      ? colors.primaryDark
      : variant === 'outline'
        ? colors.primary
        : colors.onPrimary;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: Boolean(isDisabled), busy: Boolean(loading) }}
      disabled={isDisabled}
      style={({ pressed }) => [
        containerStyle,
        pressed && !isDisabled ? styles.pressed : undefined,
        style as ViewStyle,
      ]}
      {...rest}
    >
      {loading ? (
        <ActivityIndicator color={labelColor} />
      ) : (
        <Text variant="button" style={{ color: labelColor, textAlign: 'center' }}>
          {title}
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 48,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  full: { alignSelf: 'stretch' },
  pressed: { opacity: 0.88 },
  disabled: { opacity: 0.5 },
});