import { Children, Fragment, isValidElement, useState, type ReactNode } from 'react';
import { Pressable, PressableProps, StyleSheet, Switch, View, ViewProps } from 'react-native';
import { Button } from '@/src/components/ui/Button';
import { Checkbox } from '@/src/components/ui/Checkbox';
import { IconButton } from '@/src/components/ui/IconButton';
import { LinkText } from '@/src/components/ui/LinkText';
import { radius, spacing } from '@/src/theme';
import { useTheme } from '@/src/hooks/useTheme';

const controls = new Set<unknown>([Button, Checkbox, IconButton, LinkText, Pressable, Switch]);

function containsControl(node: ReactNode): boolean {
  let found = false;
  Children.forEach(node, (child) => {
    if (found || !isValidElement(child)) return;
    if (child.type === Fragment) {
      if (containsControl((child.props as { children?: ReactNode }).children)) found = true;
      return;
    }
    if (controls.has(child.type)) {
      found = true;
      return;
    }
    const nested = (child.props as { children?: ReactNode }).children;
    if (nested != null && containsControl(nested)) found = true;
  });
  return found;
}

type Props = ViewProps & {
  onPress?: PressableProps['onPress'];
};

export function Card({ style, children, onPress, accessibilityLabel, accessibilityHint, ...rest }: Props) {
  const { colors } = useTheme();
  const [pressed, setPressed] = useState(false);
  const cardStyle = [
    styles.card,
    { backgroundColor: colors.card, borderColor: colors.border },
    pressed ? styles.pressed : undefined,
    style,
  ];

  if (onPress && containsControl(children)) {
    return (
      <View style={cardStyle} {...rest}>
        {accessibilityLabel ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={accessibilityLabel}
            accessibilityHint={accessibilityHint}
            onPress={onPress}
            pointerEvents="none"
            style={styles.fill}
          />
        ) : null}
        <Pressable
          accessible={false}
          focusable={false}
          importantForAccessibility="no"
          onPress={onPress}
          onPressIn={() => setPressed(true)}
          onPressOut={() => setPressed(false)}
          style={styles.stack}
        >
          {children}
        </Pressable>
      </View>
    );
  }

  if (onPress) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityHint={accessibilityHint ?? accessibilityLabel}
        onPress={onPress}
        onPressIn={() => setPressed(true)}
        onPressOut={() => setPressed(false)}
        style={cardStyle}
      >
        <View style={styles.stack} {...rest}>
          {children}
        </View>
      </Pressable>
    );
  }

  return (
    <View style={cardStyle} accessibilityLabel={accessibilityLabel} {...rest}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing.lg,
    gap: spacing.xs,
  },
  stack: { gap: spacing.xs },
  pressed: { opacity: 0.85 },
  fill: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
});
