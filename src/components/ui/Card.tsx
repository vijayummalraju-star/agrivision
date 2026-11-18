import { Pressable, PressableProps, StyleSheet, View, ViewProps } from 'react-native';
import { radius, spacing } from '@/src/theme';
import { useTheme } from '@/src/hooks/useTheme';

type Props = ViewProps & {
  onPress?: PressableProps['onPress'];
};

export function Card({ style, children, onPress, ...rest }: Props) {
  const { colors } = useTheme();

  const content = (
    <View
      style={[
        styles.card,
        { backgroundColor: colors.card, borderColor: colors.border },
        style,
      ]}
      {...rest}
    >
      {children}
    </View>
  );

  if (onPress) {
    return (
      <Pressable
        accessibilityRole="button"
        onPress={onPress}
        style={({ pressed }) => pressed && styles.pressed}
      >
        {content}
      </Pressable>
    );
  }

  return content;
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing.lg,
  },
  pressed: { opacity: 0.92 },
});