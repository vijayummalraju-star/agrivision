import { useEffect, useState } from 'react';
import { Animated, StyleSheet, View, type DimensionValue } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useReducedMotion } from '@/src/hooks/useReducedMotion';
import { useTheme } from '@/src/hooks/useTheme';
import { radius, spacing } from '@/src/theme';

type Props = { height?: number; width?: DimensionValue };

/** Grey placeholder block shown while content loads. Pulses only when motion is allowed. */
export function Skeleton({ height = 16, width = '100%' }: Props) {
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const [opacity] = useState(() => new Animated.Value(0.6));

  useEffect(() => {
    if (reduced !== false) {
      opacity.setValue(0.6);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.45, duration: 700, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [opacity, reduced]);

  return (
    <Animated.View
      style={[styles.block, { height, width, backgroundColor: colors.border, opacity }]}
    />
  );
}

/** A few card-shaped placeholders for list screens. */
export function SkeletonList({ count = 3 }: { count?: number }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  return (
    <View accessibilityRole="progressbar" accessibilityLabel={t('common.loading')} style={styles.list}>
      {Array.from({ length: count }, (_, index) => (
        <View key={index} style={[styles.card, { borderColor: colors.border, backgroundColor: colors.card }]}>
          <Skeleton height={18} width="55%" />
          <Skeleton height={14} width="85%" />
          <Skeleton height={14} width="40%" />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  block: { borderRadius: radius.sm },
  list: { gap: spacing.md },
  card: {
    gap: spacing.sm,
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
  },
});
