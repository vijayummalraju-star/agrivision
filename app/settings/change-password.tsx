import { useRef, useState, type ComponentRef } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { TextInput as RNTextInput, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Button } from '@/src/components/ui/Button';
import { Notice } from '@/src/components/ui/Notice';
import { OfflineBanner } from '@/src/components/ui/OfflineBanner';
import { Screen } from '@/src/components/ui/Screen';
import { FormTextInput } from '@/src/components/ui/FormTextInput';
import { NewPasswordFields } from '@/src/components/auth/NewPasswordFields';
import { changePasswordSchema, type ChangePasswordInput } from '@/src/schemas/auth';
import { changePassword } from '@/src/services/auth';
import { useAuthStore } from '@/src/store/authStore';
import { spacing } from '@/src/theme';
import { errorMessageKey } from '@/src/utils/errors';

const EMPTY: ChangePasswordInput = { currentPassword: '', password: '', confirmPassword: '' };

export default function ChangePasswordScreen() {
  const { t } = useTranslation();
  const email = useAuthStore((s) => s.user?.email);
  const [failureKey, setFailureKey] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const currentRef = useRef<ComponentRef<typeof RNTextInput>>(null);
  const passwordRef = useRef<ComponentRef<typeof RNTextInput>>(null);
  const {
    control,
    handleSubmit,
    reset,
    formState: { isSubmitting },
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
      <FormTextInput
        control={control}
        name="currentPassword"
        ref={currentRef}
        label={t('settings.currentPassword')}
        secureTextEntry
        autoCapitalize="none"
        autoComplete="current-password"
        textContentType="password"
        returnKeyType="next"
        blurOnSubmit={false}
        onSubmitEditing={() => passwordRef.current?.focus()}
      />
      <NewPasswordFields
        control={control}
        label={t('auth.newPassword')}
        passwordRef={passwordRef}
        onSubmit={() => handleSubmit(onSubmit)()}
      />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  form: { gap: spacing.lg },
});
