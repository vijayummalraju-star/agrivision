import { useCallback, useRef, useState } from 'react';
import { Dimensions, FlatList, ListRenderItem, StyleSheet, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import { Screen } from '@/src/components/ui/Screen';
import { Text } from '@/src/components/ui/Text';
import { Button } from '@/src/components/ui/Button';
import { APP_CONFIG } from '@/src/constants/config';
import { spacing } from '@/src/theme';
import { useTheme } from '@/src/hooks/useTheme';

type Slide = { key: string; title: string; body: string };

const slides: Slide[] = [
  {
    key: '1',
    title: 'Scan your crops',
    body: 'Take a clear photo of leaves, stems, or fruit. Good light helps the model see details.',
  },
  {
    key: '2',
    title: 'Learn what you see',
    body: 'AgriVision highlights possible issues and care tips — for education, not lab diagnosis.',
  },
  {
    key: '3',
    title: 'Protect your field',
    body: 'Save plants, review scan history, and explore the disease library in your language.',
  },
];

export default function OnboardingScreen() {
  const { colors } = useTheme();
  const [index, setIndex] = useState(0);
  const listRef = useRef<FlatList<Slide>>(null);
  const width = Dimensions.get('window').width - spacing.lg * 2;

  const finish = async () => {
    await AsyncStorage.setItem(APP_CONFIG.onboardingKey, '1');
    router.replace('/');
  };

  const onViewableItemsChanged = useCallback(
    (info: { viewableItems: { index?: number | null }[] }) => {
      const next = info.viewableItems[0]?.index;
      if (typeof next === 'number') {
        setIndex(next);
      }
    },
    [],
  );

  const renderItem: ListRenderItem<Slide> = ({ item }) => (
    <View style={[styles.slide, { width }]}>
      <Text variant="display">{item.title}</Text>
      <Text secondary style={styles.body}>
        {item.body}
      </Text>
    </View>
  );

  return (
    <Screen>
      <Text variant="title" style={{ color: colors.primary }}>
        {APP_CONFIG.name}
      </Text>
      <Text secondary>{APP_CONFIG.tagline}</Text>

      <FlatList
        ref={listRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        data={slides}
        keyExtractor={(item) => item.key}
        renderItem={renderItem}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={{ viewAreaCoveragePercentThreshold: 60 }}
        style={styles.carousel}
      />

      <View style={styles.dots}>
        {slides.map((s, i) => (
          <View
            key={s.key}
            style={[styles.dot, { backgroundColor: i === index ? colors.primary : colors.border }]}
          />
        ))}
      </View>

      {index < slides.length - 1 ? (
        <Button
          title="Next"
          onPress={() => listRef.current?.scrollToIndex({ index: index + 1, animated: true })}
          fullWidth
        />
      ) : (
        <Button title="Get started" onPress={() => void finish()} fullWidth />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  carousel: { flexGrow: 0, marginVertical: spacing.xl },
  slide: { paddingRight: spacing.lg, gap: spacing.md },
  body: { marginTop: spacing.sm },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  dot: { width: 8, height: 8, borderRadius: 4 },
});
