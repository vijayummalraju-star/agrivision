import { useState } from 'react';
import { ActivityIndicator, Keyboard, StyleSheet, View } from 'react-native';
import { openURL } from 'expo-linking';
import { useTranslation } from 'react-i18next';
import { Button } from '@/src/components/ui/Button';
import { Card } from '@/src/components/ui/Card';
import { DisclaimerBanner } from '@/src/components/ui/DisclaimerBanner';
import { ErrorState } from '@/src/components/ui/ErrorState';
import { LinkText } from '@/src/components/ui/LinkText';
import { Notice } from '@/src/components/ui/Notice';
import { OfflineBanner } from '@/src/components/ui/OfflineBanner';
import { Screen } from '@/src/components/ui/Screen';
import { SkeletonList } from '@/src/components/ui/Skeleton';
import { Text } from '@/src/components/ui/Text';
import { TextInput } from '@/src/components/ui/TextInput';
import { useLocale } from '@/src/hooks/useLocale';
import { useTheme } from '@/src/hooks/useTheme';
import { useForecast, usePlaceSearch, useSetWeatherPlace, useWeatherPlace } from '@/src/hooks/useWeather';
import { OPEN_METEO_URL, weatherTips, type WeatherPlace } from '@/src/services/weather';
import { spacing } from '@/src/theme';
import { errorMessageKey } from '@/src/utils/errors';
import { formatDate } from '@/src/utils/format';

export default function WeatherScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const place = useWeatherPlace();
  const setPlace = useSetWeatherPlace();
  const [changing, setChanging] = useState(false);

  return (
    <Screen scroll>
      <OfflineBanner />
      {place.isLoading ? (
        <ActivityIndicator color={colors.primary} accessibilityLabel={t('common.loading')} />
      ) : place.data && !changing ? (
        <Forecast place={place.data} onChange={() => setChanging(true)} />
      ) : (
        <PlacePicker
          onPick={(picked) => {
            void setPlace(picked);
            setChanging(false);
          }}
          onRemove={
            place.data
              ? () => {
                  void setPlace(null);
                  setChanging(false);
                }
              : undefined
          }
        />
      )}
      <LinkText
        label={t('weather.attribution')}
        onPress={() => void openURL(OPEN_METEO_URL).catch(() => undefined)}
      />
      <DisclaimerBanner short />
    </Screen>
  );
}

function PlacePicker({ onPick, onRemove }: { onPick: (place: WeatherPlace) => void; onRemove?: () => void }) {
  const { t } = useTranslation();
  const [name, setName] = useState('');
  const search = usePlaceSearch();
  const ready = name.trim().length >= 2;

  const submit = () => {
    if (!ready || search.isPending) return;
    Keyboard.dismiss();
    search.mutate(name);
  };

  return (
    <View style={styles.section}>
      <Text>{t('weather.intro')}</Text>
      <Text secondary variant="bodySmall">
        {t('weather.privacy')}
      </Text>
      <TextInput
        label={t('weather.placeLabel')}
        placeholder={t('weather.placePlaceholder')}
        value={name}
        onChangeText={setName}
        maxLength={80}
        returnKeyType="search"
        onSubmitEditing={submit}
      />
      <Button title={t('weather.search')} onPress={submit} loading={search.isPending} disabled={!ready} fullWidth />
      {search.isError ? (
        <Notice tone="error" message={t(errorMessageKey(search.error, 'errors.weatherUnavailable'))} />
      ) : null}
      {search.data?.length === 0 ? <Text secondary>{t('weather.noPlaces')}</Text> : null}
      {search.data?.map((item) => (
        <Card
          key={`${item.latitude},${item.longitude},${item.name}`}
          onPress={() => onPick(item)}
          accessibilityLabel={`${item.name}, ${item.region}`}
        >
          <Text variant="label">{item.name}</Text>
          <Text secondary variant="caption">
            {item.region}
          </Text>
        </Card>
      ))}
      {onRemove ? <Button title={t('weather.remove')} variant="outline" onPress={onRemove} fullWidth /> : null}
    </View>
  );
}

/** Today as YYYY-MM-DD, to drop days that have passed from a saved forecast. */
function localToday(): string {
  const now = new Date();
  const two = (value: number) => String(value).padStart(2, '0');
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
}

function Forecast({ place, onChange }: { place: WeatherPlace; onChange: () => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const forecast = useForecast(place);
  const [today] = useState(localToday);
  const days = (forecast.data?.days ?? []).filter((day) => day.date >= today);
  const tips = weatherTips(days);
  const degrees = (value: number | null) => (value === null ? '–' : `${Math.round(value)} °C`);

  return (
    <View style={styles.section}>
      <Text variant="title">{place.name}</Text>
      <LinkText label={t('weather.change')} onPress={onChange} />

      {forecast.isLoading ? (
        <SkeletonList />
      ) : forecast.isError ? (
        <ErrorState
          message={t(errorMessageKey(forecast.error, 'errors.weatherUnavailable'))}
          onRetry={() => void forecast.refetch()}
          retrying={forecast.isFetching}
        />
      ) : days.length === 0 ? (
        <Text secondary>{t('weather.outdated')}</Text>
      ) : (
        <>
          {forecast.data?.fromCache ? (
            <Notice message={t('diseases.offlineCopy', { date: formatDate(forecast.data.savedAt, locale) })} />
          ) : null}
          <Text variant="subtitle">{t('weather.tipsTitle')}</Text>
          {tips.length === 0 ? <Text>{t('weather.noTips')}</Text> : null}
          {tips.map((tip) => (
            <Notice
              key={tip.key}
              tone={tip.key === 'rain' ? 'info' : 'warning'}
              title={t(`weather.tips.${tip.key}.title`, { date: formatDate(tip.date, locale) })}
              message={t(`weather.tips.${tip.key}.body`)}
            />
          ))}
          <Text secondary variant="caption">
            {t('weather.tipsNote')}
          </Text>

          <Text variant="subtitle">{t('weather.forecastTitle')}</Text>
          {days.map((day) => (
            <Card key={day.date}>
              <Text variant="label">{formatDate(day.date, locale)}</Text>
              <Text variant="bodySmall">
                {t('weather.temperature', { min: degrees(day.minC), max: degrees(day.maxC) })}
              </Text>
              <Text variant="bodySmall">
                {t('weather.rain', { rain: day.rainMm === null ? '–' : day.rainMm.toFixed(1) })}
              </Text>
            </Card>
          ))}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({ section: { gap: spacing.md } });
