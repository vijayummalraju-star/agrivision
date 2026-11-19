import { useEffect, useState } from 'react';
import { Keyboard, Platform, useWindowDimensions } from 'react-native';

export function keyboardBehavior(os: string): 'padding' | undefined {
  return os === 'ios' ? 'padding' : undefined;
}

/** Padding still required after the window has already shrunk for the keyboard. */
export function keyboardOverlap(keyboardHeight: number, closedHeight: number, windowHeight: number): number {
  const shrink = Math.max(0, closedHeight - windowHeight);
  return Math.max(0, keyboardHeight - shrink);
}

export function useKeyboardOverlap(): { keyboardHeight: number; androidPadding: number } {
  const { height } = useWindowDimensions();
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const [closedHeight, setClosedHeight] = useState(height);

  if (keyboardHeight === 0 && closedHeight !== height) {
    setClosedHeight(height);
  }

  useEffect(() => {
    const showName = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideName = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const show = Keyboard.addListener(showName, (event) => {
      setKeyboardHeight(event.endCoordinates?.height ?? 0);
    });
    const hide = Keyboard.addListener(hideName, () => {
      setKeyboardHeight(0);
    });
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  const androidPadding =
    Platform.OS === 'android' ? keyboardOverlap(keyboardHeight, closedHeight, height) : 0;

  return { keyboardHeight, androidPadding };
}
