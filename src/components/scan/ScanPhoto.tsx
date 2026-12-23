import { Image, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Text } from '@/src/components/ui/Text';
import { useScanImageUrl } from '@/src/hooks/useScans';
import { useTheme } from '@/src/hooks/useTheme';
import { radius } from '@/src/theme';

type Props = {
  /** Path in private storage; a short-lived link is requested for it. */
  storagePath?: string;
  /** Photo that is still on this phone. */
  localUri?: string;
  label: string;
  size?: number;
};

/** A square scan photo. Fills its container unless `size` is given. */
export function ScanPhoto({ storagePath, localUri, label, size }: Props) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const link = useScanImageUrl(localUri ? null : storagePath);
  const uri = localUri ?? link.data ?? null;
  const box = [styles.box, size ? { width: size } : styles.fill, { backgroundColor: colors.border }];

  if (!uri) {
    return (
      <View style={[box, styles.empty]}>
        {link.isLoading ? null : (
          <Text secondary variant="caption" style={styles.center}>
            {t('scan.photoUnavailable')}
          </Text>
        )}
      </View>
    );
  }
  return <Image source={{ uri }} style={box} accessibilityLabel={label} resizeMode="cover" />;
}

const styles = StyleSheet.create({
  box: { aspectRatio: 1, borderRadius: radius.md },
  fill: { width: '100%' },
  empty: { alignItems: 'center', justifyContent: 'center' },
  center: { textAlign: 'center' },
});
