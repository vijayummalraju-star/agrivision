import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Avatar } from '@/src/components/ui/Avatar';
import { Button } from '@/src/components/ui/Button';
import { Notice } from '@/src/components/ui/Notice';
import { OfflineBanner } from '@/src/components/ui/OfflineBanner';
import { Screen } from '@/src/components/ui/Screen';
import { Text } from '@/src/components/ui/Text';
import { TextInput } from '@/src/components/ui/TextInput';
import { useAuth } from '@/src/hooks/useAuth';
import { useFieldError } from '@/src/hooks/useTranslatedErrors';
import {
  changeEmailSchema,
  profileSchema,
  type ChangeEmailInput,
  type ProfileInput,
} from '@/src/schemas/auth';
import { pickAvatarPhoto, removeAvatarObject, uploadAvatar } from '@/src/services/avatar';
import { spacing } from '@/src/theme';
import { isOwnedAvatarPath } from '@/src/utils/avatarPath';
import { errorMessageKey } from '@/src/utils/errors';

type NoticeState = { tone: 'error' | 'success'; key: string } | null;

export default function EditProfileScreen() {
  const { t } = useTranslation();
  const fieldError = useFieldError();
  const { user, profile, saveProfile, changeEmail } = useAuth();
  const [notice, setNotice] = useState<NoticeState>(null);
  const [photoBusy, setPhotoBusy] = useState<'choose' | 'remove' | null>(null);
  const [emailBusy, setEmailBusy] = useState(false);
  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ProfileInput>({
    resolver: zodResolver(profileSchema),
    defaultValues: { displayName: profile?.display_name ?? '' },
  });
  const emailForm = useForm<ChangeEmailInput>({
    resolver: zodResolver(changeEmailSchema),
    defaultValues: { email: user?.email ?? '' },
  });

  const onSubmit = async (values: ProfileInput) => {
    setNotice(null);
    try {
      await saveProfile({ display_name: values.displayName });
      setNotice({ tone: 'success', key: 'settings.profileSaved' });
    } catch (error) {
      setNotice({ tone: 'error', key: errorMessageKey(error, 'errors.saveFailed') });
    }
  };

  const choosePhoto = async () => {
    if (!user?.id || photoBusy) return;
    setNotice(null);
    setPhotoBusy('choose');
    const previous = profile?.avatar_url ?? null;
    try {
      const image = await pickAvatarPhoto();
      if (!image) return;
      const path = await uploadAvatar(user.id, image);
      try {
        await saveProfile({ avatar_url: path });
      } catch (error) {
        await removeAvatarObject(user.id, path).catch(() => undefined);
        throw error;
      }
      if (previous && previous !== path && isOwnedAvatarPath(previous, user.id)) {
        await removeAvatarObject(user.id, previous).catch(() => undefined);
      }
      setNotice({ tone: 'success', key: 'settings.photoSaved' });
    } catch (error) {
      setNotice({ tone: 'error', key: errorMessageKey(error, 'errors.photoUpdateFailed') });
    } finally {
      setPhotoBusy(null);
    }
  };

  const removePhoto = async () => {
    if (!user?.id || !profile?.avatar_url || photoBusy) return;
    setNotice(null);
    setPhotoBusy('remove');
    const path = profile.avatar_url;
    try {
      if (isOwnedAvatarPath(path, user.id)) await removeAvatarObject(user.id, path);
      await saveProfile({ avatar_url: null });
      setNotice({ tone: 'success', key: 'settings.photoRemoved' });
    } catch (error) {
      setNotice({ tone: 'error', key: errorMessageKey(error, 'errors.photoUpdateFailed') });
    } finally {
      setPhotoBusy(null);
    }
  };

  const onChangeEmail = async (values: ChangeEmailInput) => {
    const next = values.email.trim();
    const current = user?.email?.trim() ?? '';
    if (current && next.toLowerCase() === current.toLowerCase()) {
      setNotice({ tone: 'error', key: 'settings.emailSame' });
      return;
    }
    setNotice(null);
    setEmailBusy(true);
    try {
      await changeEmail(next);
      setNotice({ tone: 'success', key: 'settings.emailChangeSent' });
    } catch (error) {
      setNotice({ tone: 'error', key: errorMessageKey(error, 'errors.emailChangeFailed') });
    } finally {
      setEmailBusy(false);
    }
  };

  const name = profile?.display_name?.trim() || user?.email;

  return (
    <Screen
      scroll
      footer={
        <View style={styles.form}>
          {notice ? <Notice tone={notice.tone} message={t(notice.key)} /> : null}
          <Button
            title={t('common.save')}
            onPress={() => handleSubmit(onSubmit)()}
            loading={isSubmitting}
            disabled={photoBusy !== null || emailBusy}
            fullWidth
          />
        </View>
      }
    >
      <OfflineBanner />
      <View style={styles.form}>
        <View style={styles.photo}>
          <Avatar name={name} storagePath={profile?.avatar_url} userId={user?.id} size={88} />
          <Button
            title={t('settings.choosePhoto')}
            variant="secondary"
            onPress={() => void choosePhoto()}
            loading={photoBusy === 'choose'}
            disabled={photoBusy !== null || emailBusy || isSubmitting}
            fullWidth
          />
          {profile?.avatar_url ? (
            <Button
              title={t('settings.removePhoto')}
              variant="outline"
              onPress={() => void removePhoto()}
              loading={photoBusy === 'remove'}
              disabled={photoBusy !== null || emailBusy || isSubmitting}
              fullWidth
            />
          ) : null}
        </View>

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

        <Controller
          control={emailForm.control}
          name="email"
          render={({ field: { onChange, onBlur, value } }) => (
            <TextInput
              label={t('auth.email')}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              textContentType="emailAddress"
              keyboardType="email-address"
              returnKeyType="done"
              onBlur={onBlur}
              onChangeText={onChange}
              onSubmitEditing={() => emailForm.handleSubmit(onChangeEmail)()}
              value={value}
              error={fieldError(emailForm.formState.errors.email)}
            />
          )}
        />
        {user?.email ? (
          <Text secondary variant="bodySmall">
            {t('settings.emailChangeHint', { email: user.email })}
          </Text>
        ) : null}
        <Button
          title={t('settings.changeEmail')}
          variant="outline"
          onPress={() => emailForm.handleSubmit(onChangeEmail)()}
          loading={emailBusy}
          disabled={photoBusy !== null || isSubmitting}
          fullWidth
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  form: { gap: spacing.lg },
  photo: { alignItems: 'center', gap: spacing.md },
});
