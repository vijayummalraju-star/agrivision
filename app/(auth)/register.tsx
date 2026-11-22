import { useRef, useState, type ComponentRef } from 'react';
import { router } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { TextInput as RNTextInput, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { GoogleSignInButton } from '@/src/components/auth/GoogleSignInButton';
import { pushOnce } from '@/src/components/navigation/pushOnce';
import { Button } from '@/src/components/ui/Button';
import { Checkbox } from '@/src/components/ui/Checkbox';
import { LinkText } from '@/src/components/ui/LinkText';
import { Notice } from '@/src/components/ui/Notice';
import { OfflineBanner } from '@/src/components/ui/OfflineBanner';
import { Screen } from '@/src/components/ui/Screen';
import { Text } from '@/src/components/ui/Text';
import { TextInput } from '@/src/components/ui/TextInput';
import { useAuth } from '@/src/hooks/useAuth';
import { useFieldError } from '@/src/hooks/useTranslatedErrors';
import { registerSchema, type RegisterInput } from '@/src/schemas/auth';
import { spacing } from '@/src/theme';
import { errorMessageKey } from '@/src/utils/errors';

export default function RegisterScreen() {
  const { t } = useTranslation();
  const fieldError = useFieldError();
  const { register: registerUser } = useAuth();
  const [failureKey, setFailureKey] = useState<string | null>(null);
  const nameRef = useRef<ComponentRef<typeof RNTextInput>>(null);
  const emailRef = useRef<ComponentRef<typeof RNTextInput>>(null);
  const passwordRef = useRef<ComponentRef<typeof RNTextInput>>(null);
  const confirmRef = useRef<ComponentRef<typeof RNTextInput>>(null);
  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      displayName: '',
      email: '',
      password: '',
      confirmPassword: '',
      acceptTerms: false,
    },
  });

  const onSubmit = async (values: RegisterInput) => {
    setFailureKey(null);
    try {
      const { needsConfirmation } = await registerUser(
        values.email,
        values.password,
        values.displayName,
      );
      if (needsConfirmation) {
        router.replace({ pathname: '/(auth)/verify', params: { email: values.email.trim() } });
      }
      // Otherwise the account is already signed in and the route guard takes over.
    } catch (error) {
      setFailureKey(errorMessageKey(error, 'errors.signUpFailed'));
    }
  };

  return (
    <Screen
      scroll
      footer={
        <View style={styles.footer}>
          {failureKey ? <Notice tone="error" message={t(failureKey)} /> : null}
          <Button
            title={t('auth.register')}
            onPress={() => handleSubmit(onSubmit)()}
            loading={isSubmitting}
            fullWidth
          />
        </View>
      }
    >
      <Text secondary>{t('auth.registerIntro')}</Text>
      <OfflineBanner />
      <GoogleSignInButton terms={t('auth.googleTerms')} />
      <Text secondary variant="bodySmall">
        {t('auth.emailDivider')}
      </Text>

      <View style={styles.form}>
        <Controller
          control={control}
          name="displayName"
          render={({ field: { onChange, onBlur, value } }) => (
            <TextInput
              ref={nameRef}
              label={t('auth.displayName')}
              autoComplete="name"
              textContentType="name"
              maxLength={80}
              returnKeyType="next"
              blurOnSubmit={false}
              onSubmitEditing={() => emailRef.current?.focus()}
              onBlur={onBlur}
              onChangeText={onChange}
              value={value}
              error={fieldError(errors.displayName)}
            />
          )}
        />
        <Controller
          control={control}
          name="email"
          render={({ field: { onChange, onBlur, value } }) => (
            <TextInput
              ref={emailRef}
              label={t('auth.email')}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              textContentType="emailAddress"
              keyboardType="email-address"
              returnKeyType="next"
              blurOnSubmit={false}
              onSubmitEditing={() => passwordRef.current?.focus()}
              onBlur={onBlur}
              onChangeText={onChange}
              value={value}
              error={fieldError(errors.email)}
            />
          )}
        />
        <Controller
          control={control}
          name="password"
          render={({ field: { onChange, onBlur, value } }) => (
            <TextInput
              ref={passwordRef}
              label={t('auth.password')}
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
        <Controller
          control={control}
          name="acceptTerms"
          render={({ field: { onChange, value } }) => (
            <Checkbox
              checked={value}
              onChange={onChange}
              label={t('auth.acceptTerms')}
              error={fieldError(errors.acceptTerms)}
            />
          )}
        />
        <View style={styles.links}>
          <LinkText label={t('titles.terms')} onPress={() => pushOnce('/legal/terms')} />
          <LinkText label={t('titles.privacy')} onPress={() => pushOnce('/legal/privacy')} />
        </View>
      </View>

      <LinkText label={t('auth.hasAccount')} onPress={() => router.replace('/(auth)/login')} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  form: { gap: spacing.lg },
  links: { gap: spacing.xs },
  footer: { gap: spacing.md },
});
