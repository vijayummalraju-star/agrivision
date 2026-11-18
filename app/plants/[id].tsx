import { useEffect } from 'react';
import { useLocalSearchParams, router } from 'expo-router';
import { Alert, StyleSheet, View } from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Screen } from '@/src/components/ui/Screen';
import { Text } from '@/src/components/ui/Text';
import { TextInput } from '@/src/components/ui/TextInput';
import { Button } from '@/src/components/ui/Button';
import { Loading } from '@/src/components/ui/Loading';
import { plantSchema, type PlantInput } from '@/src/schemas/plant';
import { useDeletePlant, usePlant, useUpdatePlant } from '@/src/hooks/usePlants';
import { spacing } from '@/src/theme';

export default function PlantDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const plant = usePlant(id);
  const update = useUpdatePlant();
  const remove = useDeletePlant();

  const { control, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<PlantInput>({
    resolver: zodResolver(plantSchema),
  });

  useEffect(() => {
    if (plant.data) {
      reset({ name: plant.data.name, species: plant.data.species ?? '', notes: plant.data.notes ?? '' });
    }
  }, [plant.data, reset]);

  if (plant.isLoading) return <Loading />;
  if (!plant.data) {
    return (
      <Screen>
        <Text>Plant not found</Text>
      </Screen>
    );
  }

  const plantRow = plant.data;

  const onSubmit = async (values: PlantInput) => {
    if (!plantRow) return;
    try {
      await update.mutateAsync({ id: plantRow.id, input: values });
      Alert.alert('Saved');
    } catch (e) {
      Alert.alert('Error', e instanceof Error ? e.message : 'Could not update');
    }
  };

  const onDelete = () => {
    if (!plantRow) return;
    Alert.alert('Delete plant?', 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          void remove.mutateAsync(plantRow.id).then(() => router.back());
        },
      },
    ]);
  };

  return (
    <Screen scroll>
      <View style={styles.form}>
        <Controller control={control} name="name" render={({ field: { onChange, onBlur, value } }) => (
          <TextInput label="Name" onBlur={onBlur} onChangeText={onChange} value={value} error={errors.name?.message} />
        )} />
        <Controller control={control} name="species" render={({ field: { onChange, onBlur, value } }) => (
          <TextInput label="Species" onBlur={onBlur} onChangeText={onChange} value={value ?? ''} />
        )} />
        <Controller control={control} name="notes" render={({ field: { onChange, onBlur, value } }) => (
          <TextInput label="Notes" multiline onBlur={onBlur} onChangeText={onChange} value={value ?? ''} />
        )} />
        <Button title="Save" onPress={() => void handleSubmit(onSubmit)()} loading={isSubmitting} fullWidth />
        <Button title="Scan this plant" onPress={() => router.push('/scan/capture')} variant="secondary" fullWidth />
        <Button title="Delete" variant="danger" onPress={onDelete} fullWidth />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  form: { gap: spacing.md },
});