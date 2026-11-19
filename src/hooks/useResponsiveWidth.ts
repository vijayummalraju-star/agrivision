import { useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { contentColumns, contentWidthFor, layout } from '@/src/constants/layout';

/** Window size, the capped content width, and whether a second column fits. */
export function useResponsiveWidth() {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  return {
    windowWidth: width,
    windowHeight: height,
    contentWidth: contentWidthFor(width, insets.left, insets.right),
    wide: width >= layout.wideMinWidth,
    columns: contentColumns(width),
  };
}
