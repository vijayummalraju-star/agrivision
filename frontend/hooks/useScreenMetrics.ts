import { useContext } from 'react';
import { useSafeAreaInsets, type Edge } from 'react-native-safe-area-context';
import { BottomTabBarHeightContext } from 'expo-router/build/react-navigation/bottom-tabs/utils/BottomTabBarHeightContext';
import { HeaderHeightContext } from 'expo-router/build/react-navigation/elements/Header/HeaderHeightContext';
import { HeaderShownContext } from 'expo-router/build/react-navigation/elements/Header/HeaderShownContext';
import { useKeyboardOverlap } from '@/src/hooks/useKeyboardOverlap';

export type ScreenEdge = Edge;

/**
 * Safe-area and keyboard measurements for one screen.
 * The top inset is applied only when the navigation header is hidden, so a
 * header does not add the status-bar height a second time. The bottom inset
 * is omitted on tab screens (the tab bar already clears system navigation)
 * and while the keyboard is open (the keyboard covers that inset).
 */
export function useScreenMetrics(edges?: readonly ScreenEdge[]) {
  const insets = useSafeAreaInsets();
  const headerShown = useContext(HeaderShownContext);
  const headerHeight = useContext(HeaderHeightContext) ?? 0;
  const tabBarHeight = useContext(BottomTabBarHeightContext);
  const { keyboardHeight, androidPadding } = useKeyboardOverlap();

  const inTabs = tabBarHeight !== undefined;
  const forced = edges ? new Set(edges) : null;
  const keyboardOpen = keyboardHeight > 0;

  const top = forced ? (forced.has('top') ? insets.top : 0) : headerShown ? 0 : insets.top;
  const left = forced ? (forced.has('left') ? insets.left : 0) : insets.left;
  const right = forced ? (forced.has('right') ? insets.right : 0) : insets.right;
  const wantBottom = forced ? forced.has('bottom') : !inTabs;
  const bottom = wantBottom && !keyboardOpen ? insets.bottom : 0;
  const keyboardOffset = headerShown ? headerHeight : 0;

  return {
    top,
    left,
    right,
    bottom,
    keyboardOpen,
    keyboardOffset,
    androidPadding,
    inTabs,
    insets,
  };
}
