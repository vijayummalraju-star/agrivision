import { Image, StyleSheet, View } from 'react-native';
import { radius } from '@/src/theme';

type Props = { uri: string; height?: number };

export function ImagePreview({ uri, height = 280 }: Props) {
  return (
    <View style={styles.wrap}>
      <Image
        accessibilityLabel="Selected plant photo"
        source={{ uri }}
        style={[styles.image, { height }]}
        resizeMode="cover"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { overflow: 'hidden', borderRadius: radius.lg },
  image: { width: '100%' },
});