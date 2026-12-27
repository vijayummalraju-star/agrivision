import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { PhotoButtons } from '@/src/components/scan/PhotoButtons';
import { Card } from '@/src/components/ui/Card';
import { DemoBanner, DisclaimerBanner } from '@/src/components/ui/DisclaimerBanner';
import { OfflineBanner } from '@/src/components/ui/OfflineBanner';
import { Text } from '@/src/components/ui/Text';
import { APP_CONFIG } from '@/src/constants/config';
import { usePhotoPicker } from '@/src/hooks/usePhotoPicker';
import { useTheme } from '@/src/hooks/useTheme';
import { iconSize, spacing } from '@/src/theme';

type Props = {
  /** Saved plant the scan will be linked to. */
  plantId?: string | null;
  plantName?: string | null;
  /** Crop key to preselect (from the saved plant). */
  cropType?: string | null;
};

const PHOTO_TIPS = ['light', 'close', 'focus', 'single'] as const;

/** Photo tips plus the camera and gallery buttons. Used by the Scan tab and /scan/capture. */
export function CaptureView({ plantId, plantName, cropType }: Props) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const picker = usePhotoPicker({ plantId, cropType });

  return (
    <View style={styles.wrap}>
      {APP_CONFIG.demoMode ? <DemoBanner /> : null}
      <OfflineBanner />

      <Text variant="screenTitle">{t('scan.captureTitle')}</Text>
      {plantName ? <Text secondary>{t('scan.forPlant', { name: plantName })}</Text> : null}

      <Card>
        <Text variant="label">{t('scan.tipsTitle')}</Text>
        {PHOTO_TIPS.map((tip) => (
          <View key={tip} style={styles.tip}>
            <Ionicons name="checkmark-circle-outline" size={iconSize.md} color={colors.primary} accessibilityElementsHidden />
            <Text variant="bodySmall" style={styles.tipText}>
              {t(`scan.photoTips.${tip}`)}
            </Text>
          </View>
        ))}
      </Card>

      <PhotoButtons picker={picker} />
      <DisclaimerBanner short />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.md },
  tip: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' },
  tipText: { flex: 1, minWidth: 0 },
});
