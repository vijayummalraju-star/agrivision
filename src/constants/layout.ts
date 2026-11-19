/** Shared layout numbers for the navigation shell. Spacing stays in the theme. */
export const layout = {
  /** Centered column on tablets and in landscape. */
  maxContentWidth: 720,
  /** Two-column content starts at the Android large-screen width. */
  wideMinWidth: 600,
  /**
   * Tab bar content height at the default font size, excluding the system
   * navigation inset. Tall enough for a two-line label under the icon.
   */
  tabBarContentHeight: 76,
  /** Center Scan glyph. The touch target is the whole tab, which is taller. */
  scanButtonSize: 36,
} as const;

export function contentColumns(windowWidth: number): 1 | 2 {
  return windowWidth >= layout.wideMinWidth ? 2 : 1;
}

/** Width available inside the horizontal safe area, capped for wide screens. */
export function contentWidthFor(windowWidth: number, insetLeft: number, insetRight: number): number {
  const inner = Math.max(0, windowWidth - insetLeft - insetRight);
  return Math.min(layout.maxContentWidth, inner);
}
