import { StyleSheet, View } from 'react-native';
import { Text } from '@/src/components/ui/Text';
import { useTheme } from '@/src/hooks/useTheme';

type Props = { name?: string | null; size?: number };

/** Circle with the first letter of the name. Profile photos are not supported yet. */
export function Avatar({ name, size = 48 }: Props) {
  const { colors } = useTheme();
  const initial = (name?.trim()?.[0] ?? '?').toUpperCase();

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        styles.fallback,
        { width: size, height: size, borderRadius: size / 2, backgroundColor: colors.primaryLight },
      ]}
    >
      <Text
        variant="subtitle"
        accessibilityRole="text"
        maxFontSizeMultiplier={1}
        style={{ color: colors.onPrimaryLight }}
      >
        {initial}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  fallback: { alignItems: 'center', justifyContent: 'center' },
});
