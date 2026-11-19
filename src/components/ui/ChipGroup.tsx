import { StyleSheet, View } from 'react-native';
import { Chip } from '@/src/components/ui/Chip';
import { Text } from '@/src/components/ui/Text';
import { spacing } from '@/src/theme';

type Option<T extends string> = { value: T; label: string };

type Props<T extends string> = {
  label?: string;
  options: readonly Option<T>[];
  value: T | null;
  onChange: (value: T | null) => void;
  /** When true, tapping the selected chip clears the choice. */
  allowNone?: boolean;
};

/** A labelled row of chips where one (or none) is selected. */
export function ChipGroup<T extends string>({ label, options, value, onChange, allowNone }: Props<T>) {
  return (
    <View style={styles.wrap}>
      {label ? <Text variant="label">{label}</Text> : null}
      <View style={styles.row} accessibilityRole="radiogroup" accessibilityLabel={label}>
        {options.map((option) => (
          <Chip
            key={option.value}
            label={option.label}
            accessibilityRole="radio"
            selected={option.value === value}
            onPress={() => onChange(allowNone && option.value === value ? null : option.value)}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.sm },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
