import { useCallback, useEffect, useRef, useState } from 'react';
import {
  FlatList,
  ListRenderItem,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { AgriVisionLogo } from '@/src/components/ui/AgriVisionLogo';
import { Button } from '@/src/components/ui/Button';
import { LinkText } from '@/src/components/ui/LinkText';
import { Screen } from '@/src/components/ui/Screen';
import { Text } from '@/src/components/ui/Text';
import { APP_CONFIG } from '@/src/constants/config';
import { useTheme } from '@/src/hooks/useTheme';
import { spacing } from '@/src/theme';

type Slide = { key: 'scan' | 'learn' | 'protect'; icon: keyof typeof Ionicons.glyphMap };

const slides: Slide[] = [
  { key: 'scan', icon: 'camera-outline' },
  { key: 'learn', icon: 'book-outline' },
  { key: 'protect', icon: 'shield-checkmark-outline' },
];

export default function OnboardingScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const [index, setIndex] = useState(0);
  const [page, setPage] = useState({ width: 0, height: 0 });
  const listRef = useRef<FlatList<Slide>>(null);
  const indexRef = useRef(0);
  const programmatic = useRef(false);

  useEffect(() => {
    indexRef.current = index;
  }, [index]);

  const finish = async () => {
    try {
      await AsyncStorage.setItem(APP_CONFIG.onboardingKey, '1');
    } catch {
      // Onboarding will simply be shown again next time.
    }
    router.replace('/(auth)/login');
  };

  const onCarouselLayout = (event: LayoutChangeEvent) => {
    const width = Math.round(event.nativeEvent.layout.width);
    const height = Math.round(event.nativeEvent.layout.height);
    setPage((current) => (current.width === width && current.height === height ? current : { width, height }));
  };

  useEffect(() => {
    if (page.width <= 0) return;
    programmatic.current = true;
    listRef.current?.scrollToIndex({ index: indexRef.current, animated: false });
  }, [page.width]);

  const goTo = (next: number) => {
    const clamped = Math.min(Math.max(next, 0), slides.length - 1);
    programmatic.current = true;
    setIndex(clamped);
    listRef.current?.scrollToIndex({ index: clamped, animated: true });
  };

  const onMomentumScrollEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (page.width <= 0) return;
    if (programmatic.current) {
      programmatic.current = false;
      return;
    }
    const next = Math.round(event.nativeEvent.contentOffset.x / page.width);
    const clamped = Math.min(Math.max(next, 0), slides.length - 1);
    setIndex((current) => (current === clamped ? current : clamped));
  };

  const renderItem: ListRenderItem<Slide> = useCallback(
    ({ item }) => (
      <View testID={`onboarding-slide-${item.key}`} style={{ width: page.width, height: page.height }}>
        <ScrollView
          style={styles.slideScroll}
          contentContainerStyle={styles.slide}
          nestedScrollEnabled
          showsVerticalScrollIndicator={false}
        >
          <Ionicons name={item.icon} size={64} color={colors.primary} accessibilityElementsHidden />
          <Text variant="display">{t(`onboarding.${item.key}.title`)}</Text>
          <Text secondary>{t(`onboarding.${item.key}.body`)}</Text>
        </ScrollView>
      </View>
    ),
    [colors.primary, page.height, page.width, t],
  );

  const isLast = index === slides.length - 1;

  return (
    <Screen
      footer={
        isLast ? (
          <Button title={t('onboarding.start')} onPress={() => finish()} fullWidth />
        ) : (
          <Button title={t('onboarding.next')} onPress={() => goTo(index + 1)} fullWidth />
        )
      }
    >
      <View style={styles.header}>
        <AgriVisionLogo size={40} />
        <View style={styles.brand}>
          <Text variant="title" style={{ color: colors.primary }}>
            {t('app.name')}
          </Text>
          <Text secondary>{t('app.tagline')}</Text>
        </View>
        {!isLast ? <LinkText label={t('onboarding.skip')} onPress={() => finish()} /> : null}
      </View>

      <View style={styles.carousel} onLayout={onCarouselLayout} testID="onboarding-carousel">
        <FlatList
          ref={listRef}
          style={styles.list}
          horizontal
          pagingEnabled
          scrollEnabled={page.width > 0}
          showsHorizontalScrollIndicator={false}
          data={slides}
          extraData={page}
          keyExtractor={(item) => item.key}
          renderItem={renderItem}
          onMomentumScrollEnd={onMomentumScrollEnd}
          getItemLayout={(_, itemIndex) => ({
            length: page.width,
            offset: page.width * itemIndex,
            index: itemIndex,
          })}
          onScrollToIndexFailed={(info) => {
            listRef.current?.scrollToOffset({
              offset: Math.max(page.width, 1) * info.index,
              animated: false,
            });
          }}
        />
      </View>

      <Text secondary variant="bodySmall" accessibilityLiveRegion="polite" style={styles.progress}>
        {t('onboarding.progress', { current: index + 1, total: slides.length })}
      </Text>

      <View style={styles.dots}>
        {slides.map((slide, i) => (
          <Pressable
            key={slide.key}
            accessibilityRole="button"
            accessibilityLabel={`${t(`onboarding.${slide.key}.title`)}. ${t('onboarding.progress', {
              current: i + 1,
              total: slides.length,
            })}`}
            accessibilityState={{ selected: i === index }}
            onPress={() => goTo(i)}
            style={styles.dotHit}
          >
            <View
              style={[styles.dot, { backgroundColor: i === index ? colors.primary : colors.border }]}
            />
          </Pressable>
        ))}
      </View>

    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'flex-start', flexWrap: 'wrap', gap: spacing.md },
  brand: { flex: 1, minWidth: 0 },
  carousel: { flex: 1, minHeight: 0, marginVertical: spacing.md },
  list: { flex: 1 },
  slideScroll: { flex: 1 },
  slide: { gap: spacing.md, paddingBottom: spacing.sm },
  progress: { textAlign: 'center' },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  dotHit: { minWidth: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  dot: { width: 8, height: 8, borderRadius: 4 },
});
