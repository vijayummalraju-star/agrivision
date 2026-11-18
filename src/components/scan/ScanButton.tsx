import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/src/components/ui/Button';
import { Text } from '@/src/components/ui/Text';
import { radius, spacing } from '@/src/theme';
import { useTheme } from '@/src/hooks/useTheme';

type Props = {
  onCamera: () => void;
  onGallery: () => void;
  cameraLabel: string;
  galleryLabel: string;
};

export function ScanButton({ onCamera, onGallery, cameraLabel, galleryLabel }: Props) {
  const { colors } = useTheme();

  return (
    <View style={styles.wrap}>
      <View style={[styles.hero, { backgroundColor: colors.primary }]}>
        <Ionicons name="camera" size={40} color={colors.onPrimary} />
        <Text variant="subtitle" style={{ color: colors.onPrimary }}>
          {cameraLabel}
        </Text>
      </View>
      <View style={styles.actions}>
        <Button title={cameraLabel} onPress={onCamera} fullWidth accessibilityHint="Opens camera" />
        <Button title={galleryLabel} variant="outline" onPress={onGallery} fullWidth />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.lg },
  hero: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.xxl,
    borderRadius: radius.xl,
  },
  actions: { gap: spacing.md },
});