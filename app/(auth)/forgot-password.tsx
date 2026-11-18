import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Alert } from 'react-native';
import { Screen } from '@/src/components/ui/Screen';
import { Text } from '@/src/components/ui/Text';
import { TextInput } from '@/src/components/ui/TextInput';
import { Button } from '@/src/components/ui/Button';
import { forgotPasswordSchema, type ForgotPasswordInput } from '@/src/schemas/auth';
import { sendPasswordReset } from '@/src/services/auth';

export default function ForgotPasswordScreen() {
  const { control, handleSubmit, formState: { errors, isSubmitting } } = useForm<ForgotPasswordInput>({
    resolver: zodResolver(forgotPasswordSchema),
  });

  const onSubmit = async (values: ForgotPasswordInput) => {
    try {
      await sendPasswordReset(values.email);
      Alert.alert('Email sent', 'Check your inbox for reset instructions.');
    } catch (e) {
      Alert.alert('Error', e instanceof Error ? e.message : 'Could not send reset email');
    }
  };

  return (
    <Screen scroll>
      <Text variant="body" secondary style={{ marginBottom: 16 }}>
        Enter your account email and we will send a reset link.
      </Text>
      <Controller
        control={control}
        name="email"
        render={({ field: { onChange, onBlur, value } }) => (
          <TextInput label="Email" autoCapitalize="none" keyboardType="email-address" onBlur={onBlur} onChangeText={onChange} value={value} error={errors.email?.message} />
        )}
      />
      <Button title="Send reset link" onPress={() => void handleSubmit(onSubmit)()} loading={isSubmitting} fullWidth style={{ marginTop: 16 }} />
    </Screen>
  );
}