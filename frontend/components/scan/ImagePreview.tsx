import { useEffect, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { Text } from '@/src/components/ui/Text';
import { useResponsiveWidth } from '@/src/hooks/useResponsiveWidth';
import { useTheme } from '@/src/hooks/useTheme';
import { iconSize, radius, spacing } from '@/src/theme';

type Props = {
  /** Null shows a "photo not available" placeholder. */
  uri: string | null | undefined;
  /** Pixel size of the photo, when known. Otherwise the preview measures it. */
  imageWidth?: number | null;
  imageHeight?: number | null;
  loading?: boolean;
};

/** Tallest the preview may be, so the actions below stay reachable on a short phone. */
const MAX_HEIGHT_RATIO = 0.5;

/**
 * Height of the preview box. The photo keeps its real aspect ratio and is
 * letterboxed with `contain`, so a portrait leaf is not cropped before analysis.
 */
export function scanPreviewFrame(input: {
  windowHeight: number;
  frameWidth: number;
  imageWidth?: number | null;
  imageHeight?: number | null;
}): number {
  const minHeight = spacing.xxxl * 3;
  const maxHeight = Math.max(minHeight, Math.round(input.windowHeight * MAX_HEIGHT_RATIO));
  const imageWidth = input.imageWidth ?? 0;
  const imageHeight = input.imageHeight ?? 0;
  if (input.frameWidth > 0 && imageWidth > 0 && imageHeight > 0) {
    const natural = Math.round(input.frameWidth * (imageHeight / imageWidth));
    return Math.min(maxHeight, Math.max(minHeight, natural));
  }
  return maxHeight;
}

export function ImagePreview({ uri, imageWidth, imageHeight, loading }: Props) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { windowHeight, contentWidth } = useResponsiveWidth();
  const [measuredWidth, setMeasuredWidth] = useState(0);
  const [resolved, setResolved] = useState<{ uri: string; width: number; height: number } | null>(null);

  useEffect(() => {
    if (!uri || (imageWidth && imageHeight)) return;
    let active = true;
    Image.getSize(
      uri,
      (width, height) => {
        if (active && width > 0 && height > 0) setResolved({ uri, width, height });
      },
      () => undefined,
    );
    return () => {
      active = false;
    };
  }, [uri, imageWidth, imageHeight]);

  const measured = resolved?.uri === uri ? resolved : null;
  const knownWidth = imageWidth && imageWidth > 0 ? imageWidth : measured?.width;
  const knownHeight = imageHeight && imageHeight > 0 ? imageHeight : measured?.height;
  const frameWidth = measuredWidth > 0 ? measuredWidth : contentWidth;
  const height = scanPreviewFrame({
    windowHeight,
    frameWidth,
    imageWidth: knownWidth,
    imageHeight: knownHeight,
  });

  if (!uri) {
    return (
      <View
        style={[styles.wrap, styles.placeholder, { height, backgroundColor: colors.border }]}
        accessibilityRole="image"
        accessibilityLabel={loading ? t('common.loading') : t('scan.photoUnavailable')}
      >
        <Ionicons name="image-outline" size={iconSize.xl} color={colors.textSecondary} accessibilityElementsHidden />
        <Text secondary variant="bodySmall">
          {loading ? t('common.loading') : t('scan.photoUnavailable')}
        </Text>
      </View>
    );
  }

  return (
    <View
      style={styles.wrap}
      onLayout={(event) => {
        const next = Math.round(event.nativeEvent.layout.width);
        setMeasuredWidth((current) => (current === next ? current : next));
      }}
    >
      <Image
        accessibilityLabel={t('scan.photoLabel')}
        source={{ uri }}
        style={[styles.image, { height, backgroundColor: colors.border }]}
        resizeMode="contain"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { overflow: 'hidden', borderRadius: radius.lg, alignSelf: 'stretch' },
  placeholder: { alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
  image: { width: '100%' },
});
