import type { TFunction } from 'i18next';
import { Alert } from 'react-native';

export function confirmSignOut(t: TFunction, onConfirm: () => void) {
  Alert.alert(t('settings.signOut'), t('settings.signOutConfirm'), [
    { text: t('common.cancel'), style: 'cancel' },
    { text: t('settings.signOut'), onPress: onConfirm },
  ]);
}
