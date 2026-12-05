import { useRef, useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AuthForm, type AuthFormHandle } from '@/src/components/auth/AuthForm';
import { GoogleSignInButton } from '@/src/components/auth/GoogleSignInButton';
import { pushOnce } from '@/src/components/navigation/pushOnce';
import { AgriVisionLogo } from '@/src/components/ui/AgriVisionLogo';
import { Button } from '@/src/components/ui/Button';
import { LinkText } from '@/src/components/ui/LinkText';
import { Loading } from '@/src/components/ui/Loading';
import { Notice } from '@/src/components/ui/Notice';
import { OfflineBanner } from '@/src/components/ui/OfflineBanner';
import { Screen } from '@/src/components/ui/Screen';
import { Text } from '@/src/components/ui/Text';
import { useAuth } from '@/src/hooks/useAuth';
import { useAuthLink } from '@/src/hooks/useAuthLink';
import type { LoginInput } from '@/src/schemas/auth';
import { spacing } from '@/src/theme';
import { errorMessageKey } from '@/src/utils/errors';

export default function LoginScreen() {
  const { t } = useTranslation();
  const { login } = useAuth();
  const params = useLocalSearchParams<{ email?: string }>();
  // Opening the link from the confirmation email signs the user in here.
  const link = useAuthLink();
  const [failure, setFailure] = useState<{ key: string; email: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const formRef = useRef<AuthFormHandle>(null);

  const onSubmit = async (values: LoginInput) => {
    setFailure(null);
    try {
      await login(values.email, values.password);
      // The route guard in app/_layout.tsx opens the main tabs.
    } catch (error) {
      setFailure({ key: errorMessageKey(error, 'errors.signInFailed'), email: values.email });
    }
  };

  if (link.status === 'working' || link.status === 'signedIn') {
    return (
      <Screen padded={false}>
        <Loading message={t('auth.confirmingLink')} />
      </Screen>
    );
  }

  const unconfirmed = failure?.key === 'errors.emailNotConfirmed';

  return (
    <Screen
      scroll
      footer={
        <Button
          title={t('auth.login')}
          onPress={() => formRef.current?.submit()}
          loading={submitting}
          fullWidth
        />
      }
    >
      <View style={styles.header}>
        <AgriVisionLogo size={56} />
        <Text variant="display">{t('app.name')}</Text>
        <Text secondary>{t('app.tagline')}</Text>
      </View>

      <OfflineBanner />
      {link.status === 'error' ? <Notice tone="error" message={t(link.errorKey)} /> : null}
      {failure ? (
        <Notice
          tone="error"
          message={t(failure.key)}
          actionLabel={unconfirmed ? t('auth.verifyTitle') : undefined}
          onAction={
            unconfirmed
              ? () => pushOnce({ pathname: '/(auth)/verify', params: { email: failure.email } })
              : undefined
          }
        />
      ) : null}

      <GoogleSignInButton />
      <Text secondary variant="bodySmall">
        {t('auth.emailDivider')}
      </Text>

      <AuthForm
        ref={formRef}
        hideSubmit
        onBusyChange={setSubmitting}
        onSubmit={onSubmit}
        submitLabel={t('auth.login')}
        defaultEmail={typeof params.email === 'string' ? params.email : ''}
      />

      <View style={styles.links}>
        <LinkText label={t('auth.forgot')} onPress={() => pushOnce('/(auth)/forgot-password')} />
        <LinkText label={t('auth.noAccount')} onPress={() => pushOnce('/(auth)/register')} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { gap: spacing.sm, marginBottom: spacing.md },
  links: { gap: spacing.sm },
});
