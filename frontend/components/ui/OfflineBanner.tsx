import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { Text } from '@/src/components/ui/Text';
import { useNetwork } from '@/src/hooks/useNetwork';
import { useTheme } from '@/src/hooks/useTheme';
import { radius, spacing } from '@/src/theme';

/** Shown only while the phone has no connection. */
export function OfflineBanner() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { isConnected } = useNetwork();

  if (isConnected) return null;

  return (
    <View
      accessibilityRole="alert"
      style={[styles.banner, { backgroundColor: colors.surface, borderColor: colors.warning }]}
    >
      <Ionicons name="cloud-offline-outline" size={20} color={colors.warning} accessibilityElementsHidden />
      <Text variant="bodySmall" style={styles.text}>
        {t('offline.banner')}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  text: { flex: 1, minWidth: 0 },
});
