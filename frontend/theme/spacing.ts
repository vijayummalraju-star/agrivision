export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  full: 9999,
} as const;

export const hitSlop = { top: 12, bottom: 12, left: 12, right: 12 };

/** Glyph sizes. Touch targets use `minTouchTarget`, not these values. */
export const iconSize = {
  sm: 16,
  md: 20,
  lg: 24,
  xl: 32,
} as const;

/** Minimum control size in dp. Meets the 48 dp Android target and the 44 pt iOS target. */
export const minTouchTarget = 48;