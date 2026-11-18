import { Image, StyleSheet, View } from 'react-native';
import { Text } from '@/src/components/ui/Text';
import { useTheme } from '@/src/hooks/useTheme';

type Props = { name?: string | null; uri?: string | null; size?: number };

export function Avatar({ name, uri, size = 48 }: Props) {
  const { colors } = useTheme();
  const initial = (name?.trim()?.[0] ?? '?').toUpperCase();

  if (uri) {
    return <Image accessibilityLabel={name ?? 'Profile photo'} source={{ uri }} style={{ width: size, height: size, borderRadius: size / 2 }} />;
  }

  return (
    <View
      style={[
        styles.fallback,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: colors.primaryLight,
        },
      ]}
    >
      <Text variant="subtitle" style={{ color: colors.primaryDark }}>
        {initial}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  fallback: { alignItems: 'center', justifyContent: 'center' },
});