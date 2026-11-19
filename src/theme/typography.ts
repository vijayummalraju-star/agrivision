import { TextStyle } from 'react-native';

export const fontFamily = {
  regular: undefined as string | undefined,
  medium: undefined as string | undefined,
  bold: undefined as string | undefined,
};

export const typography = {
  display: { fontSize: 28, fontWeight: '700', lineHeight: 40 },
  title: { fontSize: 22, fontWeight: '700', lineHeight: 32 },
  screenTitle: { fontSize: 22, fontWeight: '700', lineHeight: 32 },
  subtitle: { fontSize: 18, fontWeight: '600', lineHeight: 26 },
  sectionHeading: { fontSize: 18, fontWeight: '600', lineHeight: 26 },
  cardTitle: { fontSize: 16, fontWeight: '600', lineHeight: 24 },
  body: { fontSize: 16, fontWeight: '400', lineHeight: 24 },
  bodySmall: { fontSize: 14, fontWeight: '400', lineHeight: 22 },
  caption: { fontSize: 12, fontWeight: '400', lineHeight: 18 },
  label: { fontSize: 14, fontWeight: '600', lineHeight: 20 },
  button: { fontSize: 16, fontWeight: '600', lineHeight: 24 },
  error: { fontSize: 14, fontWeight: '400', lineHeight: 22 },
  navigationLabel: { fontSize: 12, fontWeight: '600', lineHeight: 18 },
} as const satisfies Record<string, TextStyle>;

export type TextVariant = keyof typeof typography;
