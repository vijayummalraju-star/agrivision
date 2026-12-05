import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { confirmSignOut } from '@/src/components/auth/confirmSignOut';
import { pushOnce } from '@/src/components/navigation/pushOnce';
import { Avatar } from '@/src/components/ui/Avatar';
import { Button } from '@/src/components/ui/Button';
import { Card } from '@/src/components/ui/Card';
import { DemoBanner } from '@/src/components/ui/DisclaimerBanner';
import { Notice } from '@/src/components/ui/Notice';
import { Screen } from '@/src/components/ui/Screen';
import { Text } from '@/src/components/ui/Text';
import { APP_CONFIG } from '@/src/constants/config';
import { useAuth } from '@/src/hooks/useAuth';
import { useTheme } from '@/src/hooks/useTheme';
import { spacing } from '@/src/theme';
import { errorMessageKey } from '@/src/utils/errors';

type Item = {
  key: 'editProfile' | 'reminders' | 'diseases' | 'assistant' | 'settings';
  icon: keyof typeof Ionicons.glyphMap;
  href: '/settings/edit-profile' | '/reminders' | '/diseases' | '/assistant' | '/settings';
};

const ITEMS: Item[] = [
  { key: 'editProfile', icon: 'person-circle-outline', href: '/settings/edit-profile' },
  { key: 'reminders', icon: 'notifications-outline', href: '/reminders' },
  { key: 'diseases', icon: 'book-outline', href: '/diseases' },
  { key: 'assistant', icon: 'chatbubbles-outline', href: '/assistant' },
  { key: 'settings', icon: 'settings-outline', href: '/settings' },
];

export default function ProfileTab() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { user, profile, logout } = useAuth();
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState<string | null>(null);
  const name = profile?.display_name?.trim() || user?.email || t('settings.account');

  const signOut = async () => {
    setSigningOut(true);
    setSignOutError(null);
    try {
      await logout();
    } catch (error) {
      setSignOutError(errorMessageKey(error, 'errors.generic'));
      setSigningOut(false);
    }
  };

  return (
    <Screen scroll>
      <View style={styles.header}>
        <Avatar name={name} storagePath={profile?.avatar_url} userId={user?.id} size={72} />
        <Text variant="title" style={styles.name}>
          {name}
        </Text>
        {user?.email && user.email !== name ? (
          <Text secondary style={styles.name}>
            {user.email}
          </Text>
        ) : null}
      </View>

      {APP_CONFIG.demoMode ? <DemoBanner /> : null}

      {ITEMS.map((item) => (
        <Card key={item.key} onPress={() => pushOnce(item.href)}>
          <View style={styles.row}>
            <Ionicons name={item.icon} size={26} color={colors.primary} accessibilityElementsHidden />
            <View style={styles.main}>
              <Text variant="subtitle">{t(`profile.items.${item.key}.title`)}</Text>
              <Text secondary variant="bodySmall">
                {t(`profile.items.${item.key}.body`)}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} accessibilityElementsHidden />
          </View>
        </Card>
      ))}

      {user ? (
        <View style={styles.signOut}>
          {signOutError ? <Notice tone="error" message={t(signOutError)} /> : null}
          <Button
            title={t('settings.signOut')}
            variant="danger"
            onPress={() => confirmSignOut(t, () => void signOut())}
            loading={signingOut}
            fullWidth
          />
        </View>
      ) : null}

      <Text secondary variant="caption" style={styles.version}>
        {t('profile.version', { version: APP_CONFIG.version })}
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { alignItems: 'center', alignSelf: 'stretch', gap: spacing.sm, marginBottom: spacing.md },
  name: { textAlign: 'center', alignSelf: 'stretch' },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  main: { flex: 1, minWidth: 0, gap: spacing.xs },
  signOut: { gap: spacing.sm, marginTop: spacing.md },
  version: { textAlign: 'center', marginTop: spacing.md },
});
