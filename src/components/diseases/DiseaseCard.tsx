import { StyleSheet, View } from 'react-native';
import { Card } from '@/src/components/ui/Card';
import { Text } from '@/src/components/ui/Text';
import { spacing } from '@/src/theme';
import type { Disease } from '@/src/types/database';

type Props = { disease: Disease; onPress?: () => void };

export function DiseaseCard({ disease, onPress }: Props) {
  return (
    <Card onPress={onPress}>
      <View style={styles.row}>
        <Text variant="subtitle">{disease.common_name}</Text>
        {disease.scientific_name ? (
          <Text secondary variant="caption">
            {disease.scientific_name}
          </Text>
        ) : null}
        <Text secondary variant="bodySmall" numberOfLines={2}>
          {disease.symptoms}
        </Text>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { gap: spacing.xs },
});