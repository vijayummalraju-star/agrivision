import { router } from 'expo-router';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Alert, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Screen } from '@/src/components/ui/Screen';
import { TextInput } from '@/src/components/ui/TextInput';
import { Button } from '@/src/components/ui/Button';
import { plantSchema, type PlantInput } from '@/src/schemas/plant';
import { useCreatePlant } from '@/src/hooks/usePlants';
import { spacing } from '@/src/theme';

export default function NewPlantScreen() {
  const { t } = useTranslation();
  const create = useCreatePlant();
  const { control, handleSubmit, formState: { errors, isSubmitting } } = useForm<PlantInput>({
    resolver: zodResolver(plantSchema),
    defaultValues: { name: '', species: '', notes: '' },
  });

  const onSubmit = async (values: PlantInput) => {
    try {
      const plant = await create.mutateAsync(values);
      router.replace(`/plants/${plant.id}`);
    } catch (e) {
      Alert.alert('Could not save', e instanceof Error ? e.message : 'Try again');
    }
  };

  return (
    <Screen scroll>
      <View style={styles.form}>
        <Controller control={control} name="name" render={({ field: { onChange, onBlur, value } }) => (
          <TextInput label="Plant name" onBlur={onBlur} onChangeText={onChange} value={value} error={errors.name?.message} />
        )} />
        <Controller control={control} name="species" render={({ field: { onChange, onBlur, value } }) => (
          <TextInput label="Species / variety" onBlur={onBlur} onChangeText={onChange} value={value ?? ''} />
        )} />
        <Controller control={control} name="notes" render={({ field: { onChange, onBlur, value } }) => (
          <TextInput label="Notes" multiline onBlur={onBlur} onChangeText={onChange} value={value ?? ''} />
        )} />
        <Button title={t('common.save')} onPress={() => void handleSubmit(onSubmit)()} loading={isSubmitting} fullWidth />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  form: { gap: spacing.lg },
});