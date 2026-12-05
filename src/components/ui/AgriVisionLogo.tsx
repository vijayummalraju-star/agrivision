import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '@/src/hooks/useTheme';

/** A plant leaf inside a camera scan frame. The adjacent heading labels it. */
export function AgriVisionLogo({ size = 48 }: { size?: number }) {
  const { colors } = useTheme();

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        styles.mark,
        {
          width: size,
          height: size,
          borderRadius: Math.round(size * 0.29),
          backgroundColor: colors.primaryLight,
        },
      ]}
    >
      <Ionicons name="scan-outline" size={Math.round(size * 0.73)} color={colors.onPrimaryLight} />
      <View style={styles.center}>
        <Ionicons name="leaf" size={Math.round(size * 0.34)} color={colors.onPrimaryLight} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  mark: { alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  center: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
});
