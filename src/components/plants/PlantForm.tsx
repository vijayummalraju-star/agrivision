import { useCallback, useEffect, useImperativeHandle, useRef, type ComponentRef, type Ref } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { StyleSheet, TextInput as RNTextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Button } from '@/src/components/ui/Button';
import { ChipGroup } from '@/src/components/ui/ChipGroup';
import { Notice } from '@/src/components/ui/Notice';
import { TextInput } from '@/src/components/ui/TextInput';
import { CROPS } from '@/src/constants/crops';
import { useFieldError } from '@/src/hooks/useTranslatedErrors';
import { plantSchema, type PlantInput } from '@/src/schemas/plant';
import { spacing } from '@/src/theme';

export type PlantFormHandle = {
  submit: () => Promise<unknown> | undefined;
};

type Props = {
  defaultValues?: Partial<PlantInput>;
  onSubmit: (values: PlantInput) => Promise<void>;
  /** Already translated error from the last save attempt. */
  submitError?: string | null;
  /** Set false when the screen pins Save in the Screen footer. */
  showSubmit?: boolean;
  onBusyChange?: (busy: boolean) => void;
  ref?: Ref<PlantFormHandle>;
};

/** Shared by "Add plant" and "Edit plant". */
export function PlantForm({
  defaultValues,
  onSubmit,
  submitError,
  showSubmit = true,
  onBusyChange,
  ref,
}: Props) {
  const { t } = useTranslation();
  const fieldError = useFieldError();
  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<PlantInput>({
    resolver: zodResolver(plantSchema),
    defaultValues: {
      name: '',
      species: '',
      cropType: '',
      plantingDate: '',
      notes: '',
      ...defaultValues,
    },
  });

  const cropOptions = CROPS.map((crop) => ({ value: crop.key, label: t(`crops.${crop.key}`) }));
  const nameRef = useRef<ComponentRef<typeof RNTextInput>>(null);
  const speciesRef = useRef<ComponentRef<typeof RNTextInput>>(null);
  const dateRef = useRef<ComponentRef<typeof RNTextInput>>(null);
  const notesRef = useRef<ComponentRef<typeof RNTextInput>>(null);
  const submitLock = useRef(false);
  const submit = useCallback(() => {
    if (submitLock.current) return;
    submitLock.current = true;
    return handleSubmit(onSubmit)().finally(() => {
      submitLock.current = false;
    });
  }, [handleSubmit, onSubmit]);

  useImperativeHandle(ref, () => ({ submit }), [submit]);
  useEffect(() => {
    onBusyChange?.(isSubmitting);
  }, [isSubmitting, onBusyChange]);

  return (
    <View style={styles.form}>
      <Controller
        control={control}
        name="name"
        render={({ field: { onChange, onBlur, value } }) => (
          <TextInput
            ref={nameRef}
            label={t('plants.name')}
            placeholder={t('plants.namePlaceholder')}
            maxLength={120}
            returnKeyType="next"
            blurOnSubmit={false}
            onSubmitEditing={() => speciesRef.current?.focus()}
            onBlur={onBlur}
            onChangeText={onChange}
            value={value}
            error={fieldError(errors.name)}
          />
        )}
      />
      <Controller
        control={control}
        name="cropType"
        render={({ field: { onChange, value } }) => (
          <ChipGroup
            label={t('plants.cropType')}
            options={cropOptions}
            value={cropOptions.find((option) => option.value === value)?.value ?? null}
            onChange={(next) => onChange(next ?? '')}
            allowNone
          />
        )}
      />
      <Controller
        control={control}
        name="species"
        render={({ field: { onChange, onBlur, value } }) => (
          <TextInput
            ref={speciesRef}
            label={t('plants.species')}
            maxLength={120}
            returnKeyType="next"
            blurOnSubmit={false}
            onSubmitEditing={() => dateRef.current?.focus()}
            onBlur={onBlur}
            onChangeText={onChange}
            value={value ?? ''}
            error={fieldError(errors.species)}
          />
        )}
      />
      <Controller
        control={control}
        name="plantingDate"
        render={({ field: { onChange, onBlur, value } }) => (
          <TextInput
            ref={dateRef}
            label={t('plants.plantingDate')}
            placeholder={t('plants.datePlaceholder')}
            hint={t('plants.dateHint')}
            keyboardType="numbers-and-punctuation"
            autoCapitalize="none"
            autoCorrect={false}
            maxLength={10}
            returnKeyType="next"
            blurOnSubmit={false}
            onSubmitEditing={() => notesRef.current?.focus()}
            onBlur={onBlur}
            onChangeText={onChange}
            value={value ?? ''}
            error={fieldError(errors.plantingDate)}
          />
        )}
      />
      <Controller
        control={control}
        name="notes"
        render={({ field: { onChange, onBlur, value } }) => (
          <TextInput
            ref={notesRef}
            label={t('plants.notes')}
            multiline
            maxLength={2000}
            onBlur={onBlur}
            onChangeText={onChange}
            value={value ?? ''}
            error={fieldError(errors.notes)}
          />
        )}
      />
      {submitError ? <Notice tone="error" message={submitError} /> : null}
      {showSubmit ? (
        <Button
          title={t('common.save')}
          onPress={submit}
          loading={isSubmitting}
          fullWidth
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: spacing.lg },
});
