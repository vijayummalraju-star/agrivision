import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { Text } from '@/src/components/ui/Text';
import { useTheme } from '@/src/hooks/useTheme';
import { minTouchTarget } from '@/src/theme';

type Props = {
  label: string;
  onPress: () => void;
  /** Use inside a sentence: no minimum height, relies on hitSlop instead. */
  inline?: boolean;
  /** Block rows are buttons. Inline text stays a link unless this is set. */
  role?: 'link' | 'button';
  style?: StyleProp<ViewStyle>;
};

/** Text action. Block rows are buttons; inline text stays a link. */
export function LinkText({ label, onPress, inline, role, style }: Props) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole={role ?? (inline ? 'link' : 'button')}
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={inline ? { top: 16, bottom: 16, left: 8, right: 8 } : undefined}
      style={({ pressed }) => [inline ? undefined : styles.block, pressed ? styles.pressed : undefined, style]}
    >
      <Text variant={inline ? 'bodySmall' : 'body'} style={{ color: colors.primary, fontWeight: '600', flexShrink: 1 }}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  block: {
    minWidth: minTouchTarget,
    minHeight: minTouchTarget,
    justifyContent: 'center',
    flexShrink: 1,
  },
  pressed: { opacity: 0.7 },
});
