import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '@/src/components/ui/Text';
import { Button } from '@/src/components/ui/Button';
import { spacing } from '@/src/theme';
import { useTheme } from '@/src/hooks/useTheme';

type Props = {
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  icon?: keyof typeof Ionicons.glyphMap;
};

export function EmptyState({ title, description, actionLabel, onAction, icon = 'leaf-outline' }: Props) {
  const { colors } = useTheme();
  return (
    <View style={styles.wrap}>
      <Ionicons name={icon} size={48} color={colors.primary} accessibilityElementsHidden />
      <Text variant="subtitle" style={styles.desc}>{title}</Text>
      {description ? (
        <Text secondary style={styles.desc}>
          {description}
        </Text>
      ) : null}
      {actionLabel && onAction ? <Button title={actionLabel} onPress={onAction} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.xxxl,
    paddingHorizontal: spacing.lg,
    width: '100%',
  },
  desc: { textAlign: 'center' },
});