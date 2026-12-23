import { useRef, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { openSettings } from 'expo-linking';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { pushOnce } from '@/src/components/navigation/pushOnce';
import { Button } from '@/src/components/ui/Button';
import { ChipGroup } from '@/src/components/ui/ChipGroup';
import { Notice } from '@/src/components/ui/Notice';
import { OfflineBanner } from '@/src/components/ui/OfflineBanner';
import { Screen } from '@/src/components/ui/Screen';
import { Text } from '@/src/components/ui/Text';
import { useLocale } from '@/src/hooks/useLocale';
import { usePlants } from '@/src/hooks/usePlants';
import { useCreateReminder } from '@/src/hooks/useReminders';
import { nextOccurrence, type ReminderKind } from '@/src/services/reminders';
import { useSettingsStore } from '@/src/store/settingsStore';
import { spacing } from '@/src/theme';
import type { ReminderRecurrence } from '@/src/types/database';
import { errorMessageKey } from '@/src/utils/errors';
import { formatDateTime } from '@/src/utils/format';

const KINDS: ReminderKind[] = ['inspect', 'water', 'rescan', 'care'];
const RECURRENCES: ReminderRecurrence[] = ['none', 'daily', 'weekly'];
const START_DAYS = ['1', '3', '5', '7'] as const;
const HOURS = ['7', '12', '18'] as const;

export default function NewReminderScreen() {
  const { t } = useTranslation();
  const locale = useLocale();
  const params = useLocalSearchParams<{ plantId?: string; kind?: string; days?: string }>();
  const plants = usePlants();
  const create = useCreateReminder();
  const notificationsEnabled = useSettingsStore((s) => s.notificationsEnabled);

  const [kind, setKind] = useState<ReminderKind>(
    () => KINDS.find((value) => value === params.kind) ?? 'inspect',
  );
  const [recurrence, setRecurrence] = useState<ReminderRecurrence>('none');
  const [startDays, setStartDays] = useState<(typeof START_DAYS)[number]>(
    () => START_DAYS.find((value) => value === params.days) ?? '1',
  );
  const [hour, setHour] = useState<(typeof HOURS)[number]>('7');
  const initialPlantId = Array.isArray(params.plantId) ? params.plantId[0] : params.plantId;
  const [plantId, setPlantId] = useState<string | null>(initialPlantId ? initialPlantId : null);
  const [errorKey, setErrorKey] = useState<string | null>(null);
  const saveLock = useRef(false);

  // Daily and weekly phone triggers keep only the hour (and weekday), not a start date.
  const when = nextOccurrence(recurrence === 'none' ? Number(startDays) : 0, Number(hour));
  const plant = plants.data?.find((item) => item.id === plantId);
  const plantOptions = (plants.data ?? []).map((item) => ({ value: item.id, label: item.name }));

  const save = () => {
    if (saveLock.current || create.isPending || !notificationsEnabled) return;
    saveLock.current = true;
    setErrorKey(null);
    const kindTitle = t(`reminders.kinds.${kind}.title`);
    return new Promise<void>((resolve) => {
      create.mutate(
        {
          title: plant ? `${kindTitle} – ${plant.name}` : kindTitle,
          body: t(`reminders.kinds.${kind}.body`),
          when,
          recurrence,
          plantId,
        },
        {
          onSuccess: () => {
            if (router.canGoBack()) router.back();
            else router.replace('/reminders');
          },
          onError: (error) => {
            saveLock.current = false;
            setErrorKey(errorMessageKey(error, 'errors.saveFailed'));
          },
          onSettled: () => resolve(),
        },
      );
    });
  };

  const denied = errorKey === 'errors.notificationsDenied';

  const footer = (
    <View style={styles.footer}>
      {!notificationsEnabled ? (
        <Notice
          tone="warning"
          message={t('reminders.disabledInApp')}
          actionLabel={t('titles.settings')}
          onAction={() => pushOnce('/settings')}
        />
      ) : null}
      {errorKey ? (
        <Notice
          tone="error"
          title={denied ? t('reminders.deniedTitle') : undefined}
          message={denied ? t('reminders.deniedBody') : t(errorKey)}
          actionLabel={denied ? t('common.openSettings') : undefined}
          onAction={denied ? () => void openSettings() : undefined}
        />
      ) : null}
      <Button
        title={t('reminders.save')}
        onPress={save}
        loading={create.isPending}
        disabled={!notificationsEnabled}
        fullWidth
      />
    </View>
  );

  return (
    <Screen scroll footer={footer}>
      <OfflineBanner />
      <Notice message={t('reminders.localNote')} />

      <ChipGroup
        label={t('reminders.kindLabel')}
        options={KINDS.map((value) => ({ value, label: t(`reminders.kinds.${value}.title`) }))}
        value={kind}
        onChange={(value) => setKind(value ?? 'inspect')}
      />
      <Text secondary variant="bodySmall">
        {t(`reminders.kinds.${kind}.body`)}
      </Text>

      {plantOptions.length > 0 ? (
        <ChipGroup
          label={t('reminders.plantLabel')}
          options={plantOptions}
          value={plantId}
          onChange={setPlantId}
          allowNone
        />
      ) : null}

      {recurrence === 'none' ? (
        <ChipGroup
          label={t('reminders.startLabel')}
          options={START_DAYS.map((value) => ({ value, label: t(`reminders.start.${value}`) }))}
          value={startDays}
          onChange={(value) => setStartDays(value ?? '1')}
        />
      ) : null}
      <ChipGroup
        label={t('reminders.timeLabel')}
        options={HOURS.map((value) => ({ value, label: t(`reminders.times.${value}`) }))}
        value={hour}
        onChange={(value) => setHour(value ?? '7')}
      />
      <ChipGroup
        label={t('reminders.repeatLabel')}
        options={RECURRENCES.map((value) => ({ value, label: t(`reminders.recurrence.${value}`) }))}
        value={recurrence}
        onChange={(value) => setRecurrence(value ?? 'none')}
      />

      <Text variant="bodySmall">
        {t('reminders.firstAt', { when: formatDateTime(when, locale) })}
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  footer: { gap: spacing.md },
});
