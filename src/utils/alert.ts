import { Alert, Platform, type AlertButton, type AlertOptions } from 'react-native';

/**
 * Drop-in for `Alert.alert` that also works on web, where React Native's
 * `Alert.alert` is a no-op. On web the first non-cancel button is treated as
 * the "OK" action of `window.confirm`; cancelling runs the cancel button.
 */
export function showAlert(
  title: string,
  message?: string,
  buttons?: AlertButton[],
  options?: AlertOptions,
): void {
  if (Platform.OS !== 'web') {
    if (options) Alert.alert(title, message, buttons, options);
    else Alert.alert(title, message, buttons);
    return;
  }

  const confirmFn = (globalThis as { confirm?: (text?: string) => boolean }).confirm;
  const text = message ? `${title}\n\n${message}` : title;
  const cancel = buttons?.find((b) => b.style === 'cancel');
  const action = buttons?.find((b) => b.style !== 'cancel');

  if (!action) {
    confirmFn?.(text);
    cancel?.onPress?.();
    return;
  }

  const accepted = confirmFn ? confirmFn(text) : false;
  if (accepted) action.onPress?.();
  else cancel?.onPress?.();
}
