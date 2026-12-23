import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Card } from '@/src/components/ui/Card';
import { IconButton } from '@/src/components/ui/IconButton';
import { SectionHeader } from '@/src/components/ui/SectionHeader';
import { Text } from '@/src/components/ui/Text';
import { useLocale } from '@/src/hooks/useLocale';
import { useCareHistory } from '@/src/hooks/useReminders';
import { useTheme } from '@/src/hooks/useTheme';
import { spacing } from '@/src/theme';
import type { Reminder } from '@/src/types/database';
import { errorMessageKey } from '@/src/utils/errors';
import { formatDateTime } from '@/src/utils/format';

type Props = {
  /** Shows only the tasks of this plant. */
  plantId?: string;
  limit?: number;
  onDelete?: (reminder: Reminder) => void;
};

/** Care tasks that were marked as done, newest first. */
export function CareHistory({ plantId, limit, onDelete }: Props) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const locale = useLocale();
  const history = useCareHistory();
  const all = history.data ?? [];
  const items = (plantId ? all.filter((item) => item.plant_id === plantId) : all).slice(0, limit);

  return (
    <View style={styles.wrap}>
      <SectionHeader title={t('reminders.historyTitle')} />
      {history.isError ? (
        <Text secondary>{t(errorMessageKey(history.error, 'errors.loadFailed'))}</Text>
      ) : items.length === 0 ? (
        <Text secondary>{history.isLoading ? t('common.loading') : t('reminders.historyEmpty')}</Text>
      ) : (
        items.map((item) => (
          <Card key={item.id}>
            <View style={styles.row}>
              <View style={styles.main}>
                <Text variant="label">{item.title}</Text>
                <Text secondary variant="caption">
                  {t('reminders.doneAt', { when: formatDateTime(item.updated_at, locale) })}
                </Text>
              </View>
              {onDelete ? (
                <IconButton
                  name="trash-outline"
                  color={colors.error}
                  label={t('reminders.deleteLabel', { title: item.title })}
                  onPress={() => onDelete(item)}
                />
              ) : null}
            </View>
          </Card>
        ))
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  main: { flex: 1, minWidth: 0, gap: spacing.xs },
});
