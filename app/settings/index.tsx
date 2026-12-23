import { useRef, useState } from 'react';
import { Pressable, StyleSheet, Switch, View } from 'react-native';
import { openSettings } from 'expo-linking';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { confirmSignOut } from '@/src/components/auth/confirmSignOut';
import { pushOnce } from '@/src/components/navigation/pushOnce';
import { Avatar } from '@/src/components/ui/Avatar';
import { Button } from '@/src/components/ui/Button';
import { Card } from '@/src/components/ui/Card';
import { ChipGroup } from '@/src/components/ui/ChipGroup';
import { LinkText } from '@/src/components/ui/LinkText';
import { Notice } from '@/src/components/ui/Notice';
import { OfflineBanner } from '@/src/components/ui/OfflineBanner';
import { Screen } from '@/src/components/ui/Screen';
import { Text } from '@/src/components/ui/Text';
import { useAuth } from '@/src/hooks/useAuth';
import { useLocale } from '@/src/hooks/useLocale';
import { reminderKeys } from '@/src/hooks/useReminders';
import { useTheme } from '@/src/hooks/useTheme';
import { SUPPORTED_LOCALES } from '@/src/i18n';
import { cancelAllReminders, ensureNotificationPermissions } from '@/src/services/notifications';
import { useSettingsStore, type ThemePreference } from '@/src/store/settingsStore';
import { spacing } from '@/src/theme';
import { errorMessageKey } from '@/src/utils/errors';
import { showAlert } from '@/src/utils/alert';

const THEMES: ThemePreference[] = ['system', 'light', 'dark'];

export default function SettingsScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const { user, profile, logout, deleteAccount, saveProfile } = useAuth();
  const locale = useLocale();
  const setLocale = useSettingsStore((s) => s.setLocale);
  const themePreference = useSettingsStore((s) => s.themePreference);
  const setThemePreference = useSettingsStore((s) => s.setThemePreference);
  const notificationsEnabled = useSettingsStore((s) => s.notificationsEnabled);
  const setNotificationsEnabled = useSettingsStore((s) => s.setNotificationsEnabled);

  const [busy, setBusy] = useState<'logout' | 'delete' | 'consent' | null>(null);
  const [errorKey, setErrorKey] = useState<string | null>(null);
  const [notificationsDenied, setNotificationsDenied] = useState(false);
  const notificationsLock = useRef(false);

  const toggleNotifications = async (value: boolean) => {
    if (notificationsLock.current) return;
    notificationsLock.current = true;
    setNotificationsDenied(false);
    try {
      if (!value) {
        setNotificationsEnabled(false);
        await cancelAllReminders();
        void queryClient.invalidateQueries({ queryKey: reminderKeys.all });
        return;
      }
      const allowed = await ensureNotificationPermissions();
      setNotificationsEnabled(allowed);
      setNotificationsDenied(!allowed);
    } finally {
      notificationsLock.current = false;
    }
  };

  const confirmLogout = () => {
    confirmSignOut(t, async () => {
      setBusy('logout');
      setErrorKey(null);
      try {
        // The route guard opens the sign-in screen once the session is gone.
        await logout();
      } catch (error) {
        setErrorKey(errorMessageKey(error, 'errors.generic'));
        setBusy(null);
      }
    });
  };

  const runDelete = async () => {
    setBusy('delete');
    setErrorKey(null);
    try {
      await deleteAccount();
    } catch (error) {
      setErrorKey(errorMessageKey(error, 'errors.deleteAccountFailed'));
      setBusy(null);
    }
  };

  const withdrawConsent = async () => {
    setBusy('consent');
    setErrorKey(null);
    try {
      await saveProfile({ ai_consent_at: null });
    } catch (error) {
      setErrorKey(errorMessageKey(error, 'errors.saveFailed'));
    } finally {
      setBusy(null);
    }
  };

  const confirmWithdrawConsent = () => {
    showAlert(t('settings.withdrawConsent'), t('settings.withdrawConsentBody'), [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('settings.withdrawConsent'), style: 'destructive', onPress: () => void withdrawConsent() },
    ]);
  };

  const confirmDeleteAccount = () => {
    showAlert(t('settings.deleteAccount'), t('settings.deleteAccountConfirm'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.continue'),
        style: 'destructive',
        onPress: () => {
          showAlert(t('settings.deleteAccountFinalTitle'), t('settings.deleteAccountFinalBody'), [
            { text: t('common.cancel'), style: 'cancel' },
            { text: t('settings.deleteAccount'), style: 'destructive', onPress: () => void runDelete() },
          ]);
        },
      },
    ]);
  };

  return (
    <Screen scroll>
      <OfflineBanner />

      <Card>
        <ChipGroup
          label={t('settings.language')}
          options={SUPPORTED_LOCALES.map((item) => ({ value: item.code, label: item.label }))}
          value={locale}
          onChange={(value) => {
            if (!value) return;
            setLocale(value);
            // Remembered on the account as well; not essential if it fails.
            saveProfile({ locale: value }).catch(() => undefined);
          }}
        />
      </Card>

      <Card>
        <ChipGroup
          label={t('settings.theme')}
          options={THEMES.map((value) => ({ value, label: t(`settings.themes.${value}`) }))}
          value={themePreference}
          onChange={(value) => value && setThemePreference(value)}
        />
      </Card>

      <Card>
        <Pressable
          accessibilityRole="switch"
          accessibilityLabel={t('settings.notifications')}
          accessibilityHint={t('settings.notificationsBody')}
          accessibilityState={{ checked: notificationsEnabled, disabled: busy !== null }}
          disabled={busy !== null}
          onPress={() => void toggleNotifications(!notificationsEnabled)}
          style={styles.switchRow}
        >
          <View style={styles.switchText}>
            <Text variant="label">{t('settings.notifications')}</Text>
            <Text secondary variant="bodySmall">
              {t('settings.notificationsBody')}
            </Text>
          </View>
          <Switch
            value={notificationsEnabled}
            onValueChange={(value) => void toggleNotifications(value)}
            trackColor={{ true: colors.primary, false: colors.border }}
            accessibilityElementsHidden
            importantForAccessibility="no"
            pointerEvents="none"
          />
        </Pressable>
        {notificationsDenied ? (
          <Notice
            tone="warning"
            title={t('reminders.deniedTitle')}
            message={t('reminders.deniedBody')}
            actionLabel={t('common.openSettings')}
            onAction={() => void openSettings()}
          />
        ) : null}
      </Card>

      <Card>
        <Text variant="label">{t('settings.account')}</Text>
        <View style={styles.accountPhoto}>
          <Avatar
            name={profile?.display_name?.trim() || user?.email}
            storagePath={profile?.avatar_url}
            userId={user?.id}
            size={56}
          />
        </View>
        <LinkText
          label={t('titles.editProfile')}
          onPress={() => pushOnce('/settings/edit-profile')}
        />
        <LinkText
          label={t('titles.changePassword')}
          onPress={() => pushOnce('/settings/change-password')}
        />
        <LinkText
          label={t('titles.feedback')}
          onPress={() => pushOnce('/settings/feedback')}
        />
      </Card>

      <Card>
        <Text variant="label">{t('settings.aiConsent')}</Text>
        <Text secondary variant="bodySmall">
          {t(profile?.ai_consent_at ? 'settings.aiConsentOn' : 'settings.aiConsentOff')}
        </Text>
        {profile?.ai_consent_at ? (
          <Button
            title={t('settings.withdrawConsent')}
            variant="outline"
            onPress={confirmWithdrawConsent}
            loading={busy === 'consent'}
            disabled={busy !== null}
          />
        ) : null}
      </Card>

      <Card>
        <Text variant="label">{t('settings.legal')}</Text>
        <LinkText
          label={t('titles.privacy')}
          onPress={() => pushOnce('/legal/privacy')}
        />
        <LinkText
          label={t('titles.terms')}
          onPress={() => pushOnce('/legal/terms')}
        />
        <LinkText
          label={t('titles.about')}
          onPress={() => pushOnce('/legal/about')}
        />
      </Card>

      {errorKey ? <Notice tone="error" message={t(errorKey)} /> : null}

      <View style={styles.actions}>
        <Button
          title={t('settings.signOut')}
          variant="outline"
          onPress={confirmLogout}
          loading={busy === 'logout'}
          disabled={busy !== null}
          fullWidth
        />
        <Button
          title={t('settings.deleteAccount')}
          variant="danger"
          onPress={confirmDeleteAccount}
          loading={busy === 'delete'}
          disabled={busy !== null}
          fullWidth
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 48,
    flexWrap: 'wrap',
  },
  switchText: { flex: 1, minWidth: 0, gap: spacing.xs },
  actions: { gap: spacing.lg },
  accountPhoto: { alignItems: 'flex-start' },
});
