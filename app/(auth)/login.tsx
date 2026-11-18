import { Link, router } from 'expo-router';
import { Alert, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Screen } from '@/src/components/ui/Screen';
import { Text } from '@/src/components/ui/Text';
import { AuthForm } from '@/src/components/auth/AuthForm';
import { useAuth } from '@/src/hooks/useAuth';
import { APP_CONFIG } from '@/src/constants/config';
import { spacing } from '@/src/theme';
import type { LoginInput } from '@/src/schemas/auth';

export default function LoginScreen() {
  const { t } = useTranslation();
  const { login } = useAuth();

  const onSubmit = async (values: LoginInput) => {
    try {
      await login(values.email, values.password);
      router.replace('/(tabs)');
    } catch (e) {
      Alert.alert('Sign in failed', e instanceof Error ? e.message : 'Please try again');
    }
  };

  return (
    <Screen scroll>
      <View style={styles.header}>
        <Text variant="display">{APP_CONFIG.name}</Text>
        <Text secondary>{t('app.tagline')}</Text>
      </View>
      <AuthForm onSubmit={onSubmit} submitLabel={t('auth.login')} />
      <Link href="/(auth)/forgot-password" asChild>
        <Text style={styles.link}>{t('auth.forgot')}</Text>
      </Link>
      <Link href="/(auth)/register" asChild>
        <Text style={styles.link}>{t('auth.noAccount')}</Text>
      </Link>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { gap: spacing.sm, marginBottom: spacing.xl },
  link: { marginTop: spacing.lg, color: '#2E7D32', fontWeight: '600' },
});