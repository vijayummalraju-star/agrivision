import { useRef, useState, type ComponentRef } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { TextInput as RNTextInput, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Button } from '@/src/components/ui/Button';
import { Notice } from '@/src/components/ui/Notice';
import { OfflineBanner } from '@/src/components/ui/OfflineBanner';
import { Screen } from '@/src/components/ui/Screen';
import { TextInput } from '@/src/components/ui/TextInput';
import { useFieldError } from '@/src/hooks/useTranslatedErrors';
import { changePasswordSchema, type ChangePasswordInput } from '@/src/schemas/auth';
import { changePassword } from '@/src/services/auth';
import { useAuthStore } from '@/src/store/authStore';
import { spacing } from '@/src/theme';
import { errorMessageKey } from '@/src/utils/errors';

const EMPTY: ChangePasswordInput = { currentPassword: '', password: '', confirmPassword: '' };

export default function ChangePasswordScreen() {
  const { t } = useTranslation();
  const fieldError = useFieldError();
  const email = useAuthStore((s) => s.user?.email);
  const [failureKey, setFailureKey] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const currentRef = useRef<ComponentRef<typeof RNTextInput>>(null);
  const passwordRef = useRef<ComponentRef<typeof RNTextInput>>(null);
  const confirmRef = useRef<ComponentRef<typeof RNTextInput>>(null);
  const {
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ChangePasswordInput>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: EMPTY,
  });

  const onSubmit = async (values: ChangePasswordInput) => {
    setFailureKey(null);
    setDone(false);
    if (!email) {
      setFailureKey('errors.sessionExpired');
      return;
    }
    try {
      await changePassword(email, values.currentPassword, values.password);
      reset(EMPTY);
      setDone(true);
    } catch (error) {
      setFailureKey(errorMessageKey(error, 'errors.passwordUpdateFailed'));
    }
  };

  return (
    <Screen
      scroll
      footer={
        <View style={styles.form}>
          {failureKey ? <Notice tone="error" message={t(failureKey)} /> : null}
          {done ? <Notice tone="success" message={t('auth.passwordUpdatedTitle')} /> : null}
          <Button
            title={t('auth.savePassword')}
            onPress={() => handleSubmit(onSubmit)()}
            loading={isSubmitting}
            fullWidth
          />
        </View>
      }
    >
      <OfflineBanner />
      <View style={styles.form}>
      <Controller
        control={control}
        name="currentPassword"
        render={({ field: { onChange, onBlur, value } }) => (
          <TextInput
            ref={currentRef}
            label={t('settings.currentPassword')}
            secureTextEntry
            autoCapitalize="none"
            autoComplete="current-password"
            textContentType="password"
            returnKeyType="next"
            blurOnSubmit={false}
            onSubmitEditing={() => passwordRef.current?.focus()}
            onBlur={onBlur}
            onChangeText={onChange}
            value={value}
            error={fieldError(errors.currentPassword)}
          />
        )}
      />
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
            label={t('auth.confirmPassword')}
            secureTextEntry
            autoCapitalize="none"
            autoComplete="new-password"
            textContentType="newPassword"
            ref={confirmRef}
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

const styles = StyleSheet.create({
  form: { gap: spacing.lg },
});
