import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/src/components/ui/Button';
import { Text } from '@/src/components/ui/Text';
import { useTheme } from '@/src/hooks/useTheme';
import { radius, spacing } from '@/src/theme';

type Tone = 'info' | 'warning' | 'error' | 'success';

type Props = {
  tone?: Tone;
  title?: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
};

const icons: Record<Tone, keyof typeof Ionicons.glyphMap> = {
  info: 'information-circle-outline',
  warning: 'warning-outline',
  error: 'alert-circle-outline',
  success: 'checkmark-circle-outline',
};

/** Inline message box, optionally with one action (for example "Open settings"). */
export function Notice({ tone = 'info', title, message, actionLabel, onAction }: Props) {
  const { colors } = useTheme();
  const color =
    tone === 'warning' ? colors.warning : tone === 'error' ? colors.error : colors.primary;

  return (
    <View style={[styles.box, { borderColor: color, backgroundColor: colors.surface }]}>
      <Ionicons name={icons[tone]} size={22} color={color} accessibilityElementsHidden />
      <View style={styles.copy}>
        {title ? <Text variant="label">{title}</Text> : null}
        {/* The role sits on the text so that the action button stays reachable. */}
        <Text
          variant="bodySmall"
          accessibilityRole={tone === 'error' ? 'alert' : undefined}
          accessibilityLiveRegion={tone === 'error' ? 'polite' : undefined}
        >
          {message}
        </Text>
        {actionLabel && onAction ? (
          <Button title={actionLabel} variant="outline" onPress={onAction} style={styles.action} />
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flexDirection: 'row',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  copy: { flex: 1, minWidth: 0, gap: spacing.xs },
  action: { alignSelf: 'flex-start', marginTop: spacing.sm },
});
