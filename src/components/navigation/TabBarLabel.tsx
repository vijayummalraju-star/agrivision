import { StyleSheet, Text, type ColorValue } from 'react-native';

type Props = {
  focused: boolean;
  color: ColorValue;
  children: string;
};

/** Tab label. Two lines, and a heavier weight when active, so colour is not the only cue. */
export function TabBarLabel({ focused, color, children }: Props) {
  return (
    <Text
      numberOfLines={2}
      adjustsFontSizeToFit
      minimumFontScale={0.85}
      maxFontSizeMultiplier={1.25}
      style={[styles.label, { color, fontWeight: focused ? '700' : '600' }]}
    >
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  label: {
    fontSize: 12,
    lineHeight: 16,
    textAlign: 'center',
    width: '100%',
  },
});
