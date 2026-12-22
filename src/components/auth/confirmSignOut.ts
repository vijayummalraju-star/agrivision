import type { TFunction } from 'i18next';
import { showAlert } from '@/src/utils/alert';


export function confirmSignOut(t: TFunction, onConfirm: () => void) {
  showAlert(t('settings.signOut'), t('settings.signOutConfirm'), [
    { text: t('common.cancel'), style: 'cancel' },
    { text: t('settings.signOut'), onPress: onConfirm },
  ]);
}
