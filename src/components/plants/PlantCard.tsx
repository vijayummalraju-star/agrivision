import { StyleSheet, View } from 'react-native';
import { Card } from '@/src/components/ui/Card';
import { Text } from '@/src/components/ui/Text';
import { spacing } from '@/src/theme';
import type { Plant } from '@/src/types/database';

type Props = {
  plant: Plant;
  onPress?: () => void;
};

export function PlantCard({ plant, onPress }: Props) {
  return (
    <Card onPress={onPress} accessibilityLabel={`Plant ${plant.name}`}>
      <View style={styles.row}>
        <Text variant="subtitle">{plant.name}</Text>
        {plant.species ? (
          <Text secondary variant="bodySmall">
            {plant.species}
          </Text>
        ) : null}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { gap: spacing.xs },
});