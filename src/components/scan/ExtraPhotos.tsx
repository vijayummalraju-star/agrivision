import { Image, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Button } from '@/src/components/ui/Button';
import { IconButton } from '@/src/components/ui/IconButton';
import { Notice } from '@/src/components/ui/Notice';
import { Text } from '@/src/components/ui/Text';
import { usePhotoPicker } from '@/src/hooks/usePhotoPicker';
import { useTheme } from '@/src/hooks/useTheme';
import { MAX_EXTRA_PHOTOS } from '@/src/schemas/scan';
import { useScanSessionStore } from '@/src/store/scanSessionStore';
import { radius, spacing } from '@/src/theme';

const THUMB = 88;

/** Lets the user add other views of the same plant before the analysis. */
export function ExtraPhotos({ disabled }: { disabled: boolean }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const photos = useScanSessionStore((s) => s.extraPhotos);
  const remove = useScanSessionStore((s) => s.removeExtraPhoto);
  const { busy, denied, failed, pick } = usePhotoPicker({ addToScan: true });
  const blocked = disabled || busy !== null;

  return (
    <View style={styles.wrap}>
      <Text variant="label">{t('scan.extraTitle')}</Text>
      <Text secondary variant="bodySmall">
        {t('scan.extraBody')}
      </Text>
      {photos.length > 0 ? (
        <View style={styles.row}>
          {photos.map((photo, index) => (
            <View key={photo.uri}>
              <Image
                source={{ uri: photo.uri }}
                style={[styles.thumb, { backgroundColor: colors.border }]}
                accessibilityLabel={t('scan.extraPhotoLabel', { number: index + 2 })}
              />
              <IconButton
                name="trash-outline"
                color={colors.error}
                label={t('scan.extraRemove', { number: index + 2 })}
                onPress={() => remove(photo.uri)}
                disabled={blocked}
              />
            </View>
          ))}
        </View>
      ) : null}
      {denied ? (
        <Notice
          tone="warning"
          message={t(denied.canAskAgain ? 'scan.permissionAskAgain' : 'scan.permissionBlocked')}
        />
      ) : null}
      {failed ? <Notice tone="error" message={t('errors.pickerFailed')} /> : null}
      {photos.length < MAX_EXTRA_PHOTOS ? (
        <View style={styles.row}>
          <Button
            title={t('scan.extraCamera')}
            variant="secondary"
            onPress={() => pick('camera')}
            loading={busy === 'camera'}
            disabled={blocked}
          />
          <Button
            title={t('scan.extraGallery')}
            variant="secondary"
            onPress={() => pick('gallery')}
            loading={busy === 'gallery'}
            disabled={blocked}
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.sm },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  thumb: { width: THUMB, height: THUMB, borderRadius: radius.md },
});
