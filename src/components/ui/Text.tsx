import { Text as RNText, TextProps, TextStyle, StyleSheet } from 'react-native';
import { typography } from '@/src/theme';
import { useTheme } from '@/src/hooks/useTheme';

type Variant = keyof typeof typography;

type Props = TextProps & {
  variant?: Variant;
  color?: string;
  secondary?: boolean;
};

export function Text({ variant = 'body', style, color, secondary, ...rest }: Props) {
  const { colors } = useTheme();
  const base = typography[variant] as TextStyle;
  const textColor = color ?? (secondary ? colors.textSecondary : colors.text);

  return (
    <RNText
      accessibilityRole={variant === 'title' || variant === 'display' ? 'header' : undefined}
      style={[base, styles.base, { color: textColor }, style]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  base: { includeFontPadding: false },
});