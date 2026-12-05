import { useCallback, useEffect, useImperativeHandle, useRef, type ComponentRef, type Ref } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { TextInput as RNTextInput, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { FormTextInput } from '@/src/components/ui/FormTextInput';
import { Button } from '@/src/components/ui/Button';
import { spacing } from '@/src/theme';
import { loginSchema, type LoginInput } from '@/src/schemas/auth';

export type AuthFormHandle = { submit: () => void };

type Props = {
  onSubmit: (values: LoginInput) => Promise<void>;
  submitLabel: string;
  defaultEmail?: string;
  /** Caller renders the submit button, for a Screen footer. */
  hideSubmit?: boolean;
  onBusyChange?: (busy: boolean) => void;
  ref?: Ref<AuthFormHandle>;
};

/** Email + password form used on the sign-in screen. */
export function AuthForm({
  onSubmit,
  submitLabel,
  defaultEmail = '',
  hideSubmit,
  onBusyChange,
  ref,
}: Props) {
  const { t } = useTranslation();
  const emailRef = useRef<ComponentRef<typeof RNTextInput>>(null);
  const passwordRef = useRef<ComponentRef<typeof RNTextInput>>(null);
  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: defaultEmail, password: '' },
  });

  const submit = useCallback(() => handleSubmit(onSubmit)(), [handleSubmit, onSubmit]);

  useImperativeHandle(ref, () => ({ submit }), [submit]);

  useEffect(() => {
    onBusyChange?.(isSubmitting);
  }, [isSubmitting, onBusyChange]);

  return (
    <View style={styles.form}>
      <FormTextInput
        control={control}
        name="email"
        ref={emailRef}
        label={t('auth.email')}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        textContentType="emailAddress"
        returnKeyType="next"
        blurOnSubmit={false}
        onSubmitEditing={() => passwordRef.current?.focus()}
      />
      <FormTextInput
        control={control}
        name="password"
        ref={passwordRef}
        label={t('auth.password')}
        secureTextEntry
        autoCapitalize="none"
        autoComplete="current-password"
        textContentType="password"
        returnKeyType="go"
        onSubmitEditing={submit}
      />
      {hideSubmit ? null : (
        <Button title={submitLabel} onPress={submit} loading={isSubmitting} fullWidth />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: spacing.lg },
});
