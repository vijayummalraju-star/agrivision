import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Alert } from 'react-native';
import { router } from 'expo-router';
import { Screen } from '@/src/components/ui/Screen';
import { TextInput } from '@/src/components/ui/TextInput';
import { Button } from '@/src/components/ui/Button';
import { resetPasswordSchema, type ResetPasswordInput } from '@/src/schemas/auth';
import { updatePassword } from '@/src/services/auth';

export default function ResetPasswordScreen() {
  const { control, handleSubmit, formState: { errors, isSubmitting } } = useForm<ResetPasswordInput>({
    resolver: zodResolver(resetPasswordSchema),
  });

  const onSubmit = async (values: ResetPasswordInput) => {
    try {
      await updatePassword(values.password);
      Alert.alert('Password updated', 'You can now use your new password.');
      router.replace('/(auth)/login');
    } catch (e) {
      Alert.alert('Update failed', e instanceof Error ? e.message : 'Try opening the reset link again');
    }
  };

  return (
    <Screen scroll>
      <Controller
        control={control}
        name="password"
        render={({ field: { onChange, onBlur, value } }) => (
          <TextInput label="New password" secureTextEntry onBlur={onBlur} onChangeText={onChange} value={value} error={errors.password?.message} />
        )}
      />
      <Controller
        control={control}
        name="confirmPassword"
        render={({ field: { onChange, onBlur, value } }) => (
          <TextInput label="Confirm password" secureTextEntry onBlur={onBlur} onChangeText={onChange} value={value} error={errors.confirmPassword?.message} />
        )}
      />
      <Button title="Save password" onPress={() => void handleSubmit(onSubmit)()} loading={isSubmitting} fullWidth style={{ marginTop: 16 }} />
    </Screen>
  );
}