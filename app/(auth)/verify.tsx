import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { TextInput as RNTextInput, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Button } from '@/src/components/ui/Button';
import { LinkText } from '@/src/components/ui/LinkText';
import { Notice } from '@/src/components/ui/Notice';
import { Screen } from '@/src/components/ui/Screen';
import { Text } from '@/src/components/ui/Text';
import { TextInput } from '@/src/components/ui/TextInput';
import { useFieldError } from '@/src/hooks/useTranslatedErrors';
import { verifyOtpSchema, type VerifyOtpInput } from '@/src/schemas/auth';
import { resendConfirmationEmail, verifyEmailCode } from '@/src/services/auth';
import { spacing } from '@/src/theme';
import { errorMessageKey } from '@/src/utils/errors';

const RESEND_WAIT_SECONDS = 60;

/**
 * Shown after sign-up. Supabase emails a confirmation link; the user opens it
 * on this phone. Entering a code is offered for projects whose email template
 * includes one.
 */
export default function VerifyScreen() {
  const { t } = useTranslation();
  const fieldError = useFieldError();
  const params = useLocalSearchParams<{ email?: string }>();
  const initialEmail = typeof params.email === 'string' ? params.email : '';

  const [notice, setNotice] = useState<{ tone: 'success' | 'error'; key: string } | null>(null);
  const [resending, setResending] = useState(false);
  const [waitSeconds, setWaitSeconds] = useState(0);

  const {
    control,
    handleSubmit,
    getValues,
    trigger,
    formState: { errors, isSubmitting },
  } = useForm<VerifyOtpInput>({
    resolver: zodResolver(verifyOtpSchema),
    defaultValues: { email: initialEmail, token: '' },
  });
  const emailRef = useRef<ComponentRef<typeof RNTextInput>>(null);
  const tokenRef = useRef<ComponentRef<typeof RNTextInput>>(null);

  useEffect(() => {
    if (waitSeconds <= 0) return;
    const id = setTimeout(() => setWaitSeconds((seconds) => seconds - 1), 1000);
    return () => clearTimeout(id);
  }, [waitSeconds]);

  const resend = async () => {
    const valid = await trigger('email');
    if (!valid) return;
    setNotice(null);
    setResending(true);
    try {
      await resendConfirmationEmail(getValues('email').trim());
      setNotice({ tone: 'success', key: 'auth.resendDone' });
      setWaitSeconds(RESEND_WAIT_SECONDS);
    } catch (error) {
      setNotice({ tone: 'error', key: errorMessageKey(error, 'errors.resendFailed') });
    } finally {
      setResending(false);
    }
  };

  const onSubmit = async (values: VerifyOtpInput) => {
    setNotice(null);
    try {
      await verifyEmailCode(values.email, values.token, 'signup');
      // A session now exists; the route guard opens the main tabs.
    } catch (error) {
      setNotice({ tone: 'error', key: errorMessageKey(error, 'errors.codeInvalid') });
    }
  };

  return (
    <Screen
      scroll
      footer={
        <Button
          title={t('auth.verifyCode')}
          onPress={() => handleSubmit(onSubmit)()}
          loading={isSubmitting}
          fullWidth
        />
      }
    >
      <Text variant="title">{t('auth.verifyHeading')}</Text>
      <Text>{t('auth.verifyBody')}</Text>
      <Text secondary variant="bodySmall">
        {t('auth.verifySpam')}
      </Text>

      <View style={styles.form}>
        <Controller
          control={control}
          name="email"
          render={({ field: { onChange, onBlur, value } }) => (
            <TextInput
              ref={emailRef}
              label={t('auth.email')}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              returnKeyType="next"
              blurOnSubmit={false}
              onSubmitEditing={() => tokenRef.current?.focus()}
              onBlur={onBlur}
              onChangeText={onChange}
              value={value}
              error={fieldError(errors.email)}
            />
          )}
        />

        {notice ? <Notice tone={notice.tone} message={t(notice.key)} /> : null}

        <Button
          title={
            waitSeconds > 0 ? t('auth.resendWait', { seconds: waitSeconds }) : t('auth.resend')
          }
          variant="outline"
          onPress={() => resend()}
          loading={resending}
          disabled={waitSeconds > 0}
          fullWidth
        />

        <Text variant="label">{t('auth.codeHeading')}</Text>
        <Text secondary variant="bodySmall">
          {t('auth.codeBody')}
        </Text>
        <Controller
          control={control}
          name="token"
          render={({ field: { onChange, onBlur, value } }) => (
            <TextInput
              ref={tokenRef}
              label={t('auth.code')}
              keyboardType="number-pad"
              autoComplete="one-time-code"
              textContentType="oneTimeCode"
              maxLength={8}
              returnKeyType="done"
              onBlur={onBlur}
              onChangeText={onChange}
              onSubmitEditing={() => handleSubmit(onSubmit)()}
              value={value}
              error={fieldError(errors.token)}
            />
          )}
        />
      </View>

      <LinkText
        label={t('auth.backToLogin')}
        onPress={() =>
          router.replace({ pathname: '/(auth)/login', params: { email: getValues('email').trim() } })
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  form: { gap: spacing.lg, marginTop: spacing.md },
});
