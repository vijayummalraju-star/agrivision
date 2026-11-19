import { useId, useState, type ComponentRef, type Ref } from 'react';
import { TextInput as RNTextInput, TextInputProps, StyleSheet, View } from 'react-native';
import { IconButton } from '@/src/components/ui/IconButton';
import { Text } from '@/src/components/ui/Text';
import { radius, spacing, minTouchTarget } from '@/src/theme';
import { useTheme } from '@/src/hooks/useTheme';
import { useTranslation } from 'react-i18next';

type Props = TextInputProps & {
  label?: string;
  /** Already translated error text. */
  error?: string;
  /** Helper text shown under the field when there is no error. */
  hint?: string;
  /**
   * When `secureTextEntry` is set, a show/hide control is added.
   * Pass `false` to keep the field secure with no toggle.
   */
  passwordToggle?: boolean;
  ref?: Ref<ComponentRef<typeof RNTextInput>>;
};

export function TextInput({
  label,
  error,
  hint,
  style,
  multiline,
  ref,
  secureTextEntry,
  passwordToggle = true,
  maxFontSizeMultiplier,
  ...rest
}: Props) {
  const { colors } = useTheme();
  const { t } = useTranslation();
  const [hidden, setHidden] = useState(true);
  const fieldId = useId();
  const showToggle = Boolean(secureTextEntry) && passwordToggle;
  const labelId = label ? `${fieldId}-label` : undefined;
  const errorId = error ? `${fieldId}-error` : undefined;
  const labelledBy = [labelId, errorId].filter((id): id is string => Boolean(id));

  return (
    <View style={styles.wrap}>
      {label ? (
        <Text variant="label" nativeID={labelId}>
          {label}
        </Text>
      ) : null}
      <View style={styles.field}>
        <RNTextInput
          ref={ref}
          placeholderTextColor={colors.textSecondary}
          accessibilityLabel={label}
          accessibilityLabelledBy={labelledBy.length > 0 ? labelledBy : undefined}
          accessibilityHint={error ?? hint}
          secureTextEntry={showToggle ? hidden : secureTextEntry}
          multiline={multiline}
          textAlignVertical={multiline ? 'top' : 'center'}
          maxFontSizeMultiplier={maxFontSizeMultiplier ?? 1.8}
          style={[
            styles.input,
            multiline ? styles.multiline : undefined,
            showToggle ? styles.inputWithToggle : undefined,
            {
              backgroundColor: colors.inputBackground,
              borderColor: error ? colors.error : colors.borderStrong,
              color: colors.text,
            },
            style,
          ]}
          {...rest}
        />
        {showToggle ? (
          <IconButton
            name={hidden ? 'eye-outline' : 'eye-off-outline'}
            label={hidden ? t('common.showPassword') : t('common.hidePassword')}
            onPress={() => setHidden((value) => !value)}
            color={colors.text}
            style={styles.toggle}
          />
        ) : null}
      </View>
      {error ? (
        <Text variant="error" nativeID={errorId} accessibilityRole="alert">
          {error}
        </Text>
      ) : hint ? (
        <Text variant="caption" secondary>
          {hint}
        </Text>
      ) : null}
    </View>
  );
}

type PasswordFieldProps = Omit<Props, 'secureTextEntry' | 'passwordToggle'>;

/** Secure field with a show/hide control. Forwards a ref for focus moves. */
export function PasswordField(props: PasswordFieldProps) {
  return <TextInput {...props} secureTextEntry />;
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.xs },
  field: { position: 'relative' },
  input: {
    minHeight: minTouchTarget,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    fontSize: 16,
  },
  multiline: { minHeight: 96 },
  inputWithToggle: { paddingRight: minTouchTarget },
  toggle: { position: 'absolute', right: 0, top: 0, bottom: 0 },
});
