import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Button } from '@/src/components/ui/Button';
import { Notice } from '@/src/components/ui/Notice';
import { OfflineBanner } from '@/src/components/ui/OfflineBanner';
import { Screen } from '@/src/components/ui/Screen';
import { Text } from '@/src/components/ui/Text';
import { TextInput } from '@/src/components/ui/TextInput';
import { useAuth } from '@/src/hooks/useAuth';
import { useFieldError } from '@/src/hooks/useTranslatedErrors';
import { profileSchema, type ProfileInput } from '@/src/schemas/auth';
import { spacing } from '@/src/theme';
import { errorMessageKey } from '@/src/utils/errors';

export default function EditProfileScreen() {
  const { t } = useTranslation();
  const fieldError = useFieldError();
  const { user, profile, saveProfile } = useAuth();
  const [failureKey, setFailureKey] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ProfileInput>({
    resolver: zodResolver(profileSchema),
    defaultValues: { displayName: profile?.display_name ?? '' },
  });

  const onSubmit = async (values: ProfileInput) => {
    setFailureKey(null);
    setSaved(false);
    try {
      await saveProfile({ display_name: values.displayName });
      setSaved(true);
    } catch (error) {
      setFailureKey(errorMessageKey(error, 'errors.saveFailed'));
    }
  };

  return (
    <Screen
      scroll
      footer={
        <View style={styles.form}>
          {failureKey ? <Notice tone="error" message={t(failureKey)} /> : null}
          {saved ? <Notice tone="success" message={t('settings.profileSaved')} /> : null}
          <Button
            title={t('common.save')}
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
        name="displayName"
        render={({ field: { onChange, onBlur, value } }) => (
          <TextInput
            label={t('auth.displayName')}
            autoComplete="name"
            textContentType="name"
            maxLength={80}
            returnKeyType="done"
            onBlur={onBlur}
            onChangeText={onChange}
            onSubmitEditing={() => handleSubmit(onSubmit)()}
            value={value}
            error={fieldError(errors.displayName)}
          />
        )}
      />
      {user?.email ? (
        <Text secondary variant="bodySmall">
          {t('settings.emailFixed', { email: user.email })}
        </Text>
      ) : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  form: { gap: spacing.lg },
});
