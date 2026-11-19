import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { pushOnce } from '@/src/components/navigation/pushOnce';
import { Button } from '@/src/components/ui/Button';
import { Notice } from '@/src/components/ui/Notice';
import { OfflineBanner } from '@/src/components/ui/OfflineBanner';
import { Screen } from '@/src/components/ui/Screen';
import { Text } from '@/src/components/ui/Text';
import { TextInput } from '@/src/components/ui/TextInput';
import { useFieldError } from '@/src/hooks/useTranslatedErrors';
import { forgotPasswordSchema, type ForgotPasswordInput } from '@/src/schemas/auth';
import { sendPasswordReset } from '@/src/services/auth';
import { spacing } from '@/src/theme';
import { errorMessageKey } from '@/src/utils/errors';

export default function ForgotPasswordScreen() {
  const { t } = useTranslation();
  const fieldError = useFieldError();
  const [failureKey, setFailureKey] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordInput>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  });

  const onSubmit = async (values: ForgotPasswordInput) => {
    setFailureKey(null);
    setSentTo(null);
    try {
      await sendPasswordReset(values.email);
      setSentTo(values.email);
    } catch (error) {
      setFailureKey(errorMessageKey(error, 'errors.resetSendFailed'));
    }
  };

  return (
    <Screen
      scroll
      footer={
        <View style={styles.form}>
          {failureKey ? <Notice tone="error" message={t(failureKey)} /> : null}
          {sentTo ? (
            <Notice
              tone="success"
              title={t('auth.resetSentTitle')}
              message={t('auth.resetSentBody')}
              actionLabel={t('auth.haveCode')}
              onAction={() =>
                pushOnce({ pathname: '/(auth)/reset-password', params: { email: sentTo } })
              }
            />
          ) : null}
          <Button
            title={sentTo ? t('auth.sendAgain') : t('auth.sendReset')}
            variant={sentTo ? 'outline' : 'primary'}
            onPress={() => handleSubmit(onSubmit)()}
            loading={isSubmitting}
            fullWidth
          />
        </View>
      }
    >
      <Text secondary>{t('auth.forgotBody')}</Text>
      <OfflineBanner />

      <View style={styles.form}>
        <Controller
          control={control}
          name="email"
          render={({ field: { onChange, onBlur, value } }) => (
            <TextInput
              label={t('auth.email')}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              keyboardType="email-address"
              returnKeyType="send"
              onBlur={onBlur}
              onChangeText={onChange}
              onSubmitEditing={() => handleSubmit(onSubmit)()}
              value={value}
              error={fieldError(errors.email)}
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
