import { ReactElement, ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
  type RefreshControlProps,
  type ViewStyle,
} from 'react-native';
import { layout } from '@/src/constants/layout';
import { keyboardBehavior } from '@/src/hooks/useKeyboardOverlap';
import { useScreenMetrics, type ScreenEdge } from '@/src/hooks/useScreenMetrics';
import { useTheme } from '@/src/hooks/useTheme';
import { spacing } from '@/src/theme';

type Props = {
  children: ReactNode;
  scroll?: boolean;
  padded?: boolean;
  style?: ViewStyle;
  refreshControl?: ReactElement<RefreshControlProps>;
  /** Stays above the keyboard and the system navigation area. */
  footer?: ReactNode;
  /**
   * Safe-area edges to pad. When omitted, the top edge is applied only if the
   * navigation header is hidden, the side edges always, and the bottom edge
   * only outside the tab bar.
   */
  edges?: readonly ScreenEdge[];
  /**
   * Bottom system inset on the body. Defaults to the same value as `padded`.
   * Leave it unset on list screens that already add `useScreenMetrics().bottom`.
   */
  safeBottom?: boolean;
  /**
   * Shrink the body while the keyboard is open. Scroll screens and footers
   * already do this. List screens with a search field need it too, or Android
   * edge-to-edge leaves the field under the keyboard.
   */
  avoidKeyboard?: boolean;
};

/** True when this screen should shrink for the keyboard. */
export function shouldLiftForKeyboard(options: {
  scroll?: boolean;
  footer?: boolean;
  avoidKeyboard?: boolean;
}): boolean {
  return Boolean(options.scroll || options.footer || options.avoidKeyboard);
}

export function Screen({
  children,
  scroll,
  padded = true,
  style,
  refreshControl,
  footer,
  edges,
  safeBottom,
  avoidKeyboard,
}: Props) {
  const { colors } = useTheme();
  const metrics = useScreenMetrics(edges);
  // Padded screens take the bottom inset here. Unpadded screens (lists, chat)
  // already add `bottom` on their own content, so the default stays off for them.
  const applyBottom = (safeBottom ?? padded) && !footer;
  const bodyInset = applyBottom ? metrics.bottom : 0;
  // Scroll views and footers are lifted with the screen. A custom composer
  // applies `androidPadding` itself, so it is not lifted a second time.
  const liftForKeyboard = shouldLiftForKeyboard({ scroll, footer: Boolean(footer), avoidKeyboard });
  const designBottom = padded ? spacing.xl : scroll ? spacing.xxxl : 0;
  const contentStyle = [
    padded ? styles.padded : null,
    { paddingBottom: designBottom + bodyInset },
    style,
  ];

  const body = scroll ? (
    <ScrollView
      testID="screen-body"
      style={styles.fill}
      contentContainerStyle={[styles.scrollContent, ...contentStyle]}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      refreshControl={refreshControl}
    >
      {children}
    </ScrollView>
  ) : (
    <View testID="screen-body" style={[styles.fill, ...contentStyle]}>
      {children}
    </View>
  );

  return (
    <View testID="screen-root" style={[styles.safe, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView
        testID="screen-avoiding"
        style={[styles.fill, { paddingBottom: liftForKeyboard ? metrics.androidPadding : 0 }]}
        behavior={keyboardBehavior(Platform.OS)}
        keyboardVerticalOffset={Platform.OS === 'ios' ? metrics.keyboardOffset : 0}
      >
        <View
          testID="screen-frame"
          style={[
            styles.frame,
            {
              paddingTop: metrics.top,
              paddingLeft: metrics.left,
              paddingRight: metrics.right,
            },
          ]}
        >
          {body}
          {footer ? (
            <View
              testID="screen-footer"
              style={{
                paddingBottom: metrics.keyboardOpen ? spacing.sm : Math.max(metrics.bottom, spacing.sm),
                paddingHorizontal: padded ? spacing.lg : 0,
                backgroundColor: colors.background,
              }}
            >
              {footer}
            </View>
          ) : null}
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  fill: { flex: 1 },
  frame: {
    flex: 1,
    width: '100%',
    maxWidth: layout.maxContentWidth,
    alignSelf: 'center',
  },
  padded: { paddingHorizontal: spacing.lg, paddingTop: spacing.md },
  scrollContent: { flexGrow: 1, gap: spacing.md },
});
