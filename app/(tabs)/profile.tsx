import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Screen } from '@/src/components/ui/Screen';
import { Text } from '@/src/components/ui/Text';
import { Button } from '@/src/components/ui/Button';
import { Avatar } from '@/src/components/ui/Avatar';
import { Card } from '@/src/components/ui/Card';
import { useAuth } from '@/src/hooks/useAuth';
import { APP_CONFIG } from '@/src/constants/config';
import { spacing } from '@/src/theme';

export default function ProfileTab() {
  const { t } = useTranslation();
  const { user, profile, logout } = useAuth();

  return (
    <Screen scroll>
      <View style={styles.header}>
        <Avatar name={profile?.display_name ?? user?.email ?? 'Farmer'} uri={profile?.avatar_url} size={72} />
        <Text variant="title">{profile?.display_name ?? user?.email}</Text>
        <Text secondary>{APP_CONFIG.tagline}</Text>
      </View>

      <Card onPress={() => router.push('/settings')}>
        <Text variant="subtitle">{t('settings.title')}</Text>
        <Text secondary variant="bodySmall">
          Language, theme, notifications
        </Text>
      </Card>

      <Card onPress={() => router.push('/diseases')}>
        <Text variant="subtitle">Disease library</Text>
        <Text secondary variant="bodySmall">
          Learn about common crop issues
        </Text>
      </Card>

      <Card onPress={() => router.push('/assistant')}>
        <Text variant="subtitle">Field assistant</Text>
        <Text secondary variant="bodySmall">
          Ask educational questions about your crops
        </Text>
      </Card>

      <Button title={t('settings.signOut')} variant="outline" onPress={() => void logout()} fullWidth style={styles.signOut} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { alignItems: 'center', gap: spacing.sm, marginBottom: spacing.xl },
  signOut: { marginTop: spacing.xl },
});