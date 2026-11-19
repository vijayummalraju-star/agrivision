import { spacing } from '@/src/theme';
import { layout } from '@/src/constants/layout';

/**
 * Tab bar height is the content plus the system navigation inset.
 * A larger system font adds room for two label lines, capped at the
 * navigation-label scale limit so the bar cannot grow without bound.
 */
export function tabBarFrame(
  bottomInset: number,
  fontScale = 1,
): { height: number; paddingTop: number; paddingBottom: number } {
  const inset = Math.max(0, bottomInset);
  const scale = Math.min(Math.max(fontScale, 1), 1.25);
  const extra = Math.round((scale - 1) * 40);
  return {
    height: layout.tabBarContentHeight + extra + inset,
    paddingTop: spacing.sm,
    paddingBottom: inset,
  };
}
