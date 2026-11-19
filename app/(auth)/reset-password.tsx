import { useRef, useState, type ComponentRef } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { TextInput as RNTextInput, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Button } from '@/src/components/ui/Button';
import { LinkText } from '@/src/components/ui/LinkText';
import { Loading } from '@/src/components/ui/Loading';
import { Notice } from '@/src/components/ui/Notice';
import { Screen } from '@/src/components/ui/Screen';
import { Text } from '@/src/components/ui/Text';
import { TextInput } from '@/src/components/ui/TextInput';
import { useAuthLink } from '@/src/hooks/useAuthLink';
import { useFieldError } from '@/src/hooks/useTranslatedErrors';
import {
  resetPasswordSchema,
  verifyOtpSchema,
  type ResetPasswordInput,
  type VerifyOtpInput,
} from '@/src/schemas/auth';
import { updatePassword, verifyEmailCode } from '@/src/services/auth';
import { useAuthStore } from '@/src/store/authStore';
import { spacing } from '@/src/theme';
import { errorMessageKey } from '@/src/utils/errors';

/**
 * Opened by the link in the password-reset email (agrivision://reset-password…).
 * The link signs the user in; they then choose a new password. Without a
 * link, the code from the email can be entered instead.
 */
export default function ResetPasswordScreen() {
  const { t } = useTranslation();
  const link = useAuthLink();
  const signedIn = useAuthStore((s) => Boolean(s.session));

  if (link.status === 'working' || (link.status === 'signedIn' && !signedIn)) {
    return (
      <Screen padded={false}>
        <Loading message={t('auth.confirmingLink')} />
      </Screen>
    );
  }

  if (signedIn) return <NewPasswordForm />;
  return <RecoveryCodeForm linkErrorKey={link.status === 'error' ? link.errorKey : null} />;
}

function NewPasswordForm() {
  const { t } = useTranslation();
  const fieldError = useFieldError();
  const [failureKey, setFailureKey] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordInput>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: '', confirmPassword: '' },
  });
  const passwordRef = useRef<ComponentRef<typeof RNTextInput>>(null);
  const confirmRef = useRef<ComponentRef<typeof RNTextInput>>(null);

  const onSubmit = async (values: ResetPasswordInput) => {
    setFailureKey(null);
    try {
      await updatePassword(values.password);
      setDone(true);
    } catch (error) {
      setFailureKey(errorMessageKey(error, 'errors.passwordUpdateFailed'));
    }
  };

  if (done) {
    return (
      <Screen
        scroll
        footer={<Button title={t('common.continue')} onPress={() => router.replace('/(tabs)')} fullWidth />}
      >
        <Notice tone="success" title={t('auth.passwordUpdatedTitle')} message={t('auth.passwordUpdatedBody')} />
      </Screen>
    );
  }

  return (
    <Screen
      scroll
      footer={
        <View style={styles.form}>
          {failureKey ? <Notice tone="error" message={t(failureKey)} /> : null}
          <Button
            title={t('auth.savePassword')}
            onPress={() => handleSubmit(onSubmit)()}
            loading={isSubmitting}
            fullWidth
          />
        </View>
      }
    >
      <View style={styles.form}>
        <Text secondary>{t('auth.resetBody')}</Text>
        <Controller
          control={control}
          name="password"
          render={({ field: { onChange, onBlur, value } }) => (
            <TextInput
              ref={passwordRef}
              label={t('auth.newPassword')}
              hint={t('auth.passwordHint')}
              secureTextEntry
              autoCapitalize="none"
              autoComplete="new-password"
              textContentType="newPassword"
              returnKeyType="next"
              blurOnSubmit={false}
              onSubmitEditing={() => confirmRef.current?.focus()}
              onBlur={onBlur}
              onChangeText={onChange}
              value={value}
              error={fieldError(errors.password)}
            />
          )}
        />
        <Controller
          control={control}
          name="confirmPassword"
          render={({ field: { onChange, onBlur, value } }) => (
            <TextInput
              ref={confirmRef}
              label={t('auth.confirmPassword')}
              secureTextEntry
              autoCapitalize="none"
              autoComplete="new-password"
              textContentType="newPassword"
              returnKeyType="go"
              onBlur={onBlur}
              onChangeText={onChange}
              onSubmitEditing={() => handleSubmit(onSubmit)()}
              value={value}
              error={fieldError(errors.confirmPassword)}
            />
          )}
        />
      </View>
    </Screen>
  );
}

function RecoveryCodeForm({ linkErrorKey }: { linkErrorKey: string | null }) {
  const { t } = useTranslation();
  const fieldError = useFieldError();
  const params = useLocalSearchParams<{ email?: string }>();
  const [failureKey, setFailureKey] = useState<string | null>(null);
  const emailRef = useRef<ComponentRef<typeof RNTextInput>>(null);
  const tokenRef = useRef<ComponentRef<typeof RNTextInput>>(null);
  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<VerifyOtpInput>({
    resolver: zodResolver(verifyOtpSchema),
    defaultValues: { email: typeof params.email === 'string' ? params.email : '', token: '' },
  });

  const onSubmit = async (values: VerifyOtpInput) => {
    setFailureKey(null);
    try {
      // Success signs the user in, which switches this screen to the password form.
      await verifyEmailCode(values.email, values.token, 'recovery');
    } catch (error) {
      setFailureKey(errorMessageKey(error, 'errors.codeInvalid'));
    }
  };

  return (
    <Screen
      scroll
      footer={
        <View style={styles.form}>
          {failureKey ? <Notice tone="error" message={t(failureKey)} /> : null}
          <Button
            title={t('auth.verifyCode')}
            onPress={() => handleSubmit(onSubmit)()}
            loading={isSubmitting}
            fullWidth
          />
        </View>
      }
    >
      <View style={styles.form}>
        {linkErrorKey ? <Notice tone="error" message={t(linkErrorKey)} /> : null}
        <Text variant="title">{t('auth.resetLinkHeading')}</Text>
        <Text>{t('auth.resetLinkBody')}</Text>
        <Text variant="label">{t('auth.codeHeading')}</Text>
        <Text secondary variant="bodySmall">
          {t('auth.codeBody')}
        </Text>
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
        <LinkText label={t('auth.sendAgain')} onPress={() => router.replace('/(auth)/forgot-password')} />
        <LinkText label={t('auth.backToLogin')} onPress={() => router.replace('/(auth)/login')} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  form: { gap: spacing.lg },
});
