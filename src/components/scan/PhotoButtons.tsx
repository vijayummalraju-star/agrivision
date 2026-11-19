import { StyleSheet, View } from 'react-native';
import { openSettings } from 'expo-linking';
import { useTranslation } from 'react-i18next';
import { Button } from '@/src/components/ui/Button';
import { Notice } from '@/src/components/ui/Notice';
import type { PhotoPickerState } from '@/src/hooks/usePhotoPicker';
import { spacing } from '@/src/theme';

type Props = { picker: PhotoPickerState };

/** "Take photo" and "Choose from gallery", with a clear message when access is refused. */
export function PhotoButtons({ picker }: Props) {
  const { t } = useTranslation();
  const { busy, denied, failed, pick } = picker;

  return (
    <View style={styles.wrap}>
      {denied ? (
        <Notice
          tone="warning"
          title={t(denied.source === 'camera' ? 'scan.cameraDeniedTitle' : 'scan.galleryDeniedTitle')}
          message={t(denied.canAskAgain ? 'scan.permissionAskAgain' : 'scan.permissionBlocked')}
          actionLabel={t('common.openSettings')}
          onAction={() => openSettings()}
        />
      ) : null}
      {failed ? <Notice tone="error" message={t('errors.pickerFailed')} /> : null}

      <Button
        title={t('scan.camera')}
        onPress={() => pick('camera')}
        loading={busy === 'camera'}
        disabled={busy !== null}
        fullWidth
      />
      <Button
        title={t('scan.gallery')}
        variant="outline"
        onPress={() => pick('gallery')}
        loading={busy === 'gallery'}
        disabled={busy !== null}
        fullWidth
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.lg },
});
