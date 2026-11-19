import { Text as RNText, TextProps, TextStyle } from 'react-native';
import { typography, type TextVariant } from '@/src/theme';
import { useTheme } from '@/src/hooks/useTheme';

const headerVariants = new Set<TextVariant>([
  'display',
  'title',
  'screenTitle',
  'subtitle',
  'sectionHeading',
  'cardTitle',
]);

const maxScale: Record<TextVariant, number> = {
  display: 1.4,
  title: 1.4,
  screenTitle: 1.4,
  subtitle: 1.5,
  sectionHeading: 1.5,
  cardTitle: 1.5,
  body: 1.8,
  bodySmall: 1.8,
  caption: 1.6,
  label: 1.5,
  button: 1.3,
  error: 1.6,
  navigationLabel: 1.25,
};

type Props = TextProps & {
  variant?: TextVariant;
  color?: string;
  secondary?: boolean;
};

export function Text({
  variant = 'body',
  style,
  color,
  secondary,
  maxFontSizeMultiplier,
  accessibilityRole,
  ...rest
}: Props) {
  const { colors } = useTheme();
  const base = typography[variant] as TextStyle;
  const textColor =
    color ?? (variant === 'error' ? colors.error : secondary ? colors.textSecondary : colors.text);

  return (
    <RNText
      accessibilityRole={accessibilityRole ?? (headerVariants.has(variant) ? 'header' : undefined)}
      maxFontSizeMultiplier={maxFontSizeMultiplier ?? maxScale[variant]}
      style={[base, { color: textColor }, style]}
      {...rest}
    />
  );
}
