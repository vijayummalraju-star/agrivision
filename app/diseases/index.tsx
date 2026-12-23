import { useRef, useState } from 'react';
import { FlatList, Keyboard, StyleSheet, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { DiseaseCard } from '@/src/components/diseases/DiseaseCard';
import { ChipGroup } from '@/src/components/ui/ChipGroup';
import { DisclaimerBanner } from '@/src/components/ui/DisclaimerBanner';
import { EmptyState } from '@/src/components/ui/EmptyState';
import { ErrorState } from '@/src/components/ui/ErrorState';
import { Notice } from '@/src/components/ui/Notice';
import { Screen } from '@/src/components/ui/Screen';
import { SkeletonList } from '@/src/components/ui/Skeleton';
import { Text } from '@/src/components/ui/Text';
import { TextInput } from '@/src/components/ui/TextInput';
import { pushOnce } from '@/src/components/navigation/pushOnce';
import { CROPS, DISEASE_CATEGORIES, isCropKey } from '@/src/constants/crops';
import { useDiseases } from '@/src/hooks/useDiseases';
import { useListContentStyle } from '@/src/hooks/useListContentStyle';
import { useResponsiveWidth } from '@/src/hooks/useResponsiveWidth';
import { useLocale } from '@/src/hooks/useLocale';
import { spacing } from '@/src/theme';
import type { Disease } from '@/src/types/database';
import { errorMessageKey } from '@/src/utils/errors';
import { formatDate } from '@/src/utils/format';

export default function DiseasesScreen() {
  const { t } = useTranslation();
  const { columns } = useResponsiveWidth();
  const listContent = useListContentStyle();
  const locale = useLocale();
  const params = useLocalSearchParams<{ crop?: string }>();
  const [search, setSearch] = useState('');
  const [crop, setCrop] = useState<string | null>(isCropKey(params.crop) ? params.crop : null);
  const [category, setCategory] = useState<string | null>(null);
  const library = useDiseases({ search, crop, category });
  const listRef = useRef<FlatList<Disease>>(null);

  const header = (
    <View style={styles.header}>
      <TextInput
        label={t('diseases.searchLabel')}
        placeholder={t('diseases.searchPlaceholder')}
        value={search}
        onChangeText={setSearch}
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="search"
        maxLength={60}
        onFocus={() => listRef.current?.scrollToOffset({ offset: 0, animated: true })}
        onSubmitEditing={() => Keyboard.dismiss()}
      />
      <DisclaimerBanner short />
      {library.data?.fromCache ? (
        <Notice
          message={t('diseases.offlineCopy', { date: formatDate(library.data.savedAt, locale) })}
        />
      ) : null}
      {locale !== 'en' ? (
        <Text secondary variant="caption">
          {t('diseases.translationDraft')}
        </Text>
      ) : null}
      <ChipGroup
        label={t('diseases.cropFilter')}
        options={CROPS.map((item) => ({ value: item.key as string, label: t(`crops.${item.key}`) }))}
        value={crop}
        onChange={setCrop}
        allowNone
      />
      <ChipGroup
        label={t('diseases.categoryFilter')}
        options={DISEASE_CATEGORIES.map((item) => ({
          value: item as string,
          label: t(`diseaseCategories.${item}`),
        }))}
        value={category}
        onChange={setCategory}
        allowNone
      />
    </View>
  );

  const empty = library.isLoading ? (
    <SkeletonList />
  ) : library.isError ? (
    <ErrorState
      message={t(errorMessageKey(library.error, 'errors.loadFailed'))}
      onRetry={() => void library.refetch()}
      retrying={library.isFetching}
    />
  ) : (
    <EmptyState title={t('diseases.empty')} icon="search-outline" />
  );

  return (
    <Screen padded={false} safeBottom={false} avoidKeyboard>
      <FlatList
        ref={listRef}
        key={columns}
        style={styles.fill}
        contentContainerStyle={[styles.list, listContent]}
        columnWrapperStyle={columns > 1 ? styles.columns : undefined}
        data={library.diseases}
        numColumns={columns}
        keyExtractor={(item) => item.id}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        ListHeaderComponent={header}
        ListEmptyComponent={empty}
        renderItem={({ item }) => (
          <View style={styles.cell}>
            <DiseaseCard
              disease={item}
              onPress={() => pushOnce(`/diseases/${item.id}`)}
            />
          </View>
        )}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  list: { padding: spacing.lg, gap: spacing.md, flexGrow: 1 },
  columns: { gap: spacing.md },
  cell: { flex: 1 },
  header: { gap: spacing.md },
});
