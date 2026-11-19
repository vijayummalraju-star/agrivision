import { StyleSheet, View } from 'react-native';
import { LinkText } from '@/src/components/ui/LinkText';
import { Text } from '@/src/components/ui/Text';
import { spacing } from '@/src/theme';

type Props = { title: string; actionLabel?: string; onAction?: () => void };

export function SectionHeader({ title, actionLabel, onAction }: Props) {
  return (
    <View style={styles.row}>
      <Text variant="sectionHeading" accessibilityRole="header" style={styles.title}>
        {title}
      </Text>
      {actionLabel && onAction ? <LinkText label={actionLabel} onPress={onAction} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginTop: spacing.md },
  title: { flex: 1, flexShrink: 1, minWidth: 0 },
});
