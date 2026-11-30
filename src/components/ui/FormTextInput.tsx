import type { ComponentProps } from 'react';
import { Controller, type Control, type FieldValues, type Path } from 'react-hook-form';
import { TextInput } from '@/src/components/ui/TextInput';
import { useFieldError } from '@/src/hooks/useTranslatedErrors';

type Props<T extends FieldValues> = Omit<
  ComponentProps<typeof TextInput>,
  'value' | 'onChangeText' | 'onBlur' | 'error'
> & {
  control: Control<T>;
  name: Path<T>;
};

/** A react-hook-form text field with its translated validation error. */
export function FormTextInput<T extends FieldValues>({ control, name, ...props }: Props<T>) {
  const fieldError = useFieldError();
  return (
    <Controller
      control={control}
      name={name}
      render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
        <TextInput
          {...props}
          value={value ?? ''}
          onChangeText={onChange}
          onBlur={onBlur}
          error={fieldError(error)}
        />
      )}
    />
  );
}
