import { lightColors, darkColors, spacing, minTouchTarget, iconSize, typography } from '@/src/theme';

function channel(hex: string, index: number): number {
  const value = parseInt(hex.slice(1 + index * 2, 3 + index * 2), 16) / 255;
  return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

function luminance(hex: string): number {
  return 0.2126 * channel(hex, 0) + 0.7152 * channel(hex, 1) + 0.0722 * channel(hex, 2);
}

function contrast(foreground: string, background: string): number {
  const lighter = Math.max(luminance(foreground), luminance(background));
  const darker = Math.min(luminance(foreground), luminance(background));
  return (lighter + 0.05) / (darker + 0.05);
}

describe('theme tokens', () => {
  it('keeps the spacing scale and the 48 dp target', () => {
    expect(spacing).toEqual({ xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, xxxl: 48 });
    expect(minTouchTarget).toBe(48);
    expect(iconSize).toEqual({ sm: 16, md: 20, lg: 24, xl: 32 });
  });

  it('gives every text style enough line height for Telugu and Hindi', () => {
    for (const style of Object.values(typography)) {
      expect(style.lineHeight).toBeGreaterThanOrEqual(style.fontSize * 1.4);
    }
  });

  it('meets text contrast in light and dark themes', () => {
    const cases: [string, string, number][] = [
      [lightColors.onPrimary, lightColors.primaryButton, 4.5],
      [lightColors.onPrimary, lightColors.danger, 4.5],
      [lightColors.warning, lightColors.surface, 4.5],
      [lightColors.warning, lightColors.background, 4.5],
      [lightColors.error, lightColors.surface, 4.5],
      [lightColors.error, lightColors.background, 4.5],
      [lightColors.onPrimaryLight, lightColors.primaryLight, 4.5],
      [lightColors.primary, lightColors.surface, 4.5],
      [lightColors.primary, lightColors.background, 4.5],
      [lightColors.text, lightColors.background, 4.5],
      [lightColors.textSecondary, lightColors.background, 4.5],
      [lightColors.borderStrong, lightColors.inputBackground, 3],
      [darkColors.onPrimary, darkColors.primaryButton, 4.5],
      [darkColors.onPrimary, darkColors.danger, 4.5],
      [darkColors.error, darkColors.background, 4.5],
      [darkColors.error, darkColors.surface, 4.5],
      [darkColors.error, darkColors.inputBackground, 4.5],
      [darkColors.warning, darkColors.background, 4.5],
      [darkColors.warning, darkColors.surface, 4.5],
      [darkColors.onPrimaryLight, darkColors.primaryLight, 4.5],
      [darkColors.primary, darkColors.background, 4.5],
      [darkColors.primary, darkColors.surface, 4.5],
      [darkColors.text, darkColors.background, 4.5],
      [darkColors.textSecondary, darkColors.background, 4.5],
      [darkColors.textSecondary, darkColors.surface, 4.5],
      [darkColors.borderStrong, darkColors.inputBackground, 3],
    ];
    for (const [foreground, background, minimum] of cases) {
      expect(contrast(foreground, background)).toBeGreaterThanOrEqual(minimum);
    }
  });
});
