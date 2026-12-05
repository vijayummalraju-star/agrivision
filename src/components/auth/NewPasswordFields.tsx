import { useRef, type ComponentRef, type Ref } from 'react';
import type { TextInput as RNTextInput } from 'react-native';
import type { Control, FieldValues, Path } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { FormTextInput } from '@/src/components/ui/FormTextInput';

type Props<T extends FieldValues> = {
  control: Control<T>;
  label: string;
  passwordRef?: Ref<ComponentRef<typeof RNTextInput>>;
  onSubmit: () => void;
};

/** New password + confirmation, for forms whose schema has `password` and `confirmPassword`. */
export function NewPasswordFields<T extends FieldValues>({
  control,
  label,
  passwordRef,
  onSubmit,
}: Props<T>) {
  const { t } = useTranslation();
  const confirmRef = useRef<ComponentRef<typeof RNTextInput>>(null);
  return (
    <>
      <FormTextInput
        control={control}
        name={'password' as Path<T>}
        ref={passwordRef}
        label={label}
        hint={t('auth.passwordHint')}
        secureTextEntry
        autoCapitalize="none"
        autoComplete="new-password"
        textContentType="newPassword"
        returnKeyType="next"
        blurOnSubmit={false}
        onSubmitEditing={() => confirmRef.current?.focus()}
      />
      <FormTextInput
        control={control}
        name={'confirmPassword' as Path<T>}
        ref={confirmRef}
        label={t('auth.confirmPassword')}
        secureTextEntry
        autoCapitalize="none"
        autoComplete="new-password"
        textContentType="newPassword"
        returnKeyType="go"
        onSubmitEditing={onSubmit}
      />
    </>
  );
}
