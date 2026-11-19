import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { Text } from '@/src/components/ui/Text';
import { radius, spacing } from '@/src/theme';
import { useTheme } from '@/src/hooks/useTheme';

type Props = {
  /** Defaults to the translated educational disclaimer. */
  text?: string;
  /** Use the one-line version on busy screens. */
  short?: boolean;
};

export function DisclaimerBanner({ text, short }: Props) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  return (
    <View
      accessibilityRole="text"
      style={[styles.banner, { backgroundColor: colors.primaryLight, borderColor: colors.primary }]}
    >
      <Ionicons name="information-circle" size={22} color={colors.primary} accessibilityElementsHidden />
      <Text variant="bodySmall" style={styles.copy}>
        {text ?? t(short ? 'disclaimer.short' : 'disclaimer.educational')}
      </Text>
    </View>
  );
}

/** Marks sample data. Shown wherever demo mode puts data on screen. */
export function DemoBanner() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  return (
    <View
      accessibilityRole="alert"
      style={[styles.banner, { backgroundColor: colors.surface, borderColor: colors.warning }]}
    >
      <Ionicons name="flask-outline" size={22} color={colors.warning} accessibilityElementsHidden />
      <View style={styles.copy}>
        <Text variant="label">{t('demo.title')}</Text>
        <Text variant="bodySmall">{t('demo.body')}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  copy: { flex: 1, minWidth: 0, gap: spacing.xs },
});
