import { useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Screen } from '@/src/components/ui/Screen';
import { Text } from '@/src/components/ui/Text';
import { Button } from '@/src/components/ui/Button';
import { Card } from '@/src/components/ui/Card';
import { useAuth } from '@/src/hooks/useAuth';
import { useSettingsStore, type LocaleCode, type ThemePreference } from '@/src/store/settingsStore';
import { setAppLanguage } from '@/src/i18n';
import { spacing } from '@/src/theme';

const locales: { code: LocaleCode; label: string }[] = [
  { code: 'en', label: 'English' },
  { code: 'te', label: 'తెలుగు' },
  { code: 'hi', label: 'हिन्दी' },
];

const themes: ThemePreference[] = ['system', 'light', 'dark'];

export default function SettingsScreen() {
  const { t } = useTranslation();
  const { logout, deleteAccount } = useAuth();
  const [deleting, setDeleting] = useState(false);

  const confirmDeleteAccount = () => {
    Alert.alert(t('settings.deleteAccount'), t('settings.deleteAccountConfirm'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('settings.deleteAccount'),
        style: 'destructive',
        onPress: async () => {
          setDeleting(true);
          try {
            await deleteAccount();
          } catch {
            Alert.alert(t('settings.deleteAccount'), t('settings.deleteAccountFailed'));
          } finally {
            setDeleting(false);
          }
        },
      },
    ]);
  };
  const locale = useSettingsStore((s) => s.locale);
  const setLocale = useSettingsStore((s) => s.setLocale);
  const themePreference = useSettingsStore((s) => s.themePreference);
  const setThemePreference = useSettingsStore((s) => s.setThemePreference);

  return (
    <Screen scroll>
      <Card>
        <Text variant="subtitle">{t('settings.language')}</Text>
        <View style={styles.row}>
          {locales.map((l) => (
            <Pressable
              key={l.code}
              accessibilityRole="button"
              onPress={() => {
                setLocale(l.code);
                setAppLanguage(l.code);
              }}
              style={[styles.chip, locale === l.code && styles.chipActive]}
            >
              <Text variant="bodySmall">{l.label}</Text>
            </Pressable>
          ))}
        </View>
      </Card>

      <Card>
        <Text variant="subtitle">{t('settings.theme')}</Text>
        <View style={styles.row}>
          {themes.map((th) => (
            <Pressable
              key={th}
              accessibilityRole="button"
              onPress={() => setThemePreference(th)}
              style={[styles.chip, themePreference === th && styles.chipActive]}
            >
              <Text variant="bodySmall">{th}</Text>
            </Pressable>
          ))}
        </View>
      </Card>

      <Button title={t('settings.signOut')} variant="outline" onPress={() => void logout()} fullWidth />
      <Button
        title={t('settings.deleteAccount')}
        variant="danger"
        onPress={confirmDeleteAccount}
        loading={deleting}
        fullWidth
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.md },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#D1D5DB',
  },
  chipActive: { backgroundColor: '#E8F5E9', borderColor: '#2E7D32' },
});