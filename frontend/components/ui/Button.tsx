import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  PressableProps,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';
import { Text } from '@/src/components/ui/Text';
import { radius, spacing, minTouchTarget } from '@/src/theme';
import { useTheme } from '@/src/hooks/useTheme';

type Variant = 'primary' | 'secondary' | 'outline' | 'danger';

type Props = PressableProps & {
  title: string;
  loading?: boolean;
  variant?: Variant;
  fullWidth?: boolean;
};

function isPromise(value: unknown): value is PromiseLike<unknown> {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as { then?: unknown }).then === 'function'
  );
}

export function Button({
  title,
  loading = false,
  variant = 'primary',
  fullWidth,
  disabled,
  style,
  onPress,
  accessibilityLabel,
  accessibilityState,
  ...rest
}: Props) {
  const { colors } = useTheme();
  const pendingRef = useRef(false);
  const mounted = useRef(true);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    return () => {
      mounted.current = false;
    };
  }, []);

  const busy = Boolean(loading) || pending;
  const isDisabled = Boolean(disabled) || busy;

  const containerStyle: ViewStyle = {
    ...styles.base,
    ...(fullWidth ? styles.full : {}),
    ...(variant === 'primary' ? { backgroundColor: colors.primaryButton } : {}),
    ...(variant === 'secondary' ? { backgroundColor: colors.primaryLight } : {}),
    ...(variant === 'outline'
      ? { backgroundColor: 'transparent', borderWidth: 1, borderColor: colors.primary }
      : {}),
    ...(variant === 'danger' ? { backgroundColor: colors.danger } : {}),
    ...(isDisabled ? styles.disabled : {}),
  };

  const labelColor =
    variant === 'secondary'
      ? colors.onPrimaryLight
      : variant === 'outline'
        ? colors.primary
        : colors.onPrimary;

  const handlePress: NonNullable<PressableProps['onPress']> = (event) => {
    if (isDisabled || pendingRef.current || !onPress) return;
    const result = onPress(event);
    if (!isPromise(result)) return;
    pendingRef.current = true;
    setPending(true);
    void (async () => {
      try {
        await result;
      } finally {
        pendingRef.current = false;
        if (mounted.current) setPending(false);
      }
    })();
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={{ ...accessibilityState, disabled: isDisabled, busy }}
      disabled={isDisabled}
      onPress={handlePress}
      style={({ pressed }) => [
        containerStyle,
        pressed && !isDisabled ? styles.pressed : undefined,
        style as ViewStyle,
      ]}
      {...rest}
    >
      <View style={styles.labelSlot} pointerEvents="none">
        <Text variant="button" style={{ color: labelColor, textAlign: 'center', opacity: busy ? 0 : 1 }}>
          {title}
        </Text>
        {busy ? <ActivityIndicator color={labelColor} style={styles.spinner} /> : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: minTouchTarget,
    maxWidth: '100%',
    flexShrink: 1,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  full: { alignSelf: 'stretch' },
  pressed: { opacity: 0.88 },
  disabled: { opacity: 0.5 },
  labelSlot: { alignItems: 'center', justifyContent: 'center', maxWidth: '100%' },
  spinner: { position: 'absolute' },
});
