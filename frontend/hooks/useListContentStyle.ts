import { spacing } from '@/src/theme';
import { useScreenMetrics, type ScreenEdge } from '@/src/hooks/useScreenMetrics';

/**
 * `contentContainerStyle` for a FlatList or SectionList inside an unpadded
 * `Screen`. Includes the system navigation inset once. Do not also set
 * `safeBottom` on that Screen, or the inset is applied twice.
 */
export function useListContentStyle(edges?: readonly ScreenEdge[]) {
  const { bottom } = useScreenMetrics(edges);
  return {
    flexGrow: 1 as const,
    paddingBottom: spacing.lg + bottom,
  };
}
