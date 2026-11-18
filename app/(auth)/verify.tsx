import { useLocalSearchParams, router } from 'expo-router';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Alert } from 'react-native';
import { Screen } from '@/src/components/ui/Screen';
import { TextInput } from '@/src/components/ui/TextInput';
import { Button } from '@/src/components/ui/Button';
import { verifyOtpSchema, type VerifyOtpInput } from '@/src/schemas/auth';
import { verifyEmailOtp } from '@/src/services/auth';

export default function VerifyScreen() {
  const { email } = useLocalSearchParams<{ email?: string }>();
  const { control, handleSubmit, formState: { errors, isSubmitting } } = useForm<VerifyOtpInput>({
    resolver: zodResolver(verifyOtpSchema),
    defaultValues: { email: typeof email === 'string' ? email : '' },
  });

  const onSubmit = async (values: VerifyOtpInput) => {
    try {
      await verifyEmailOtp(values.email, values.token);
      router.replace('/(tabs)');
    } catch (e) {
      Alert.alert('Verification failed', e instanceof Error ? e.message : 'Invalid code');
    }
  };

  return (
    <Screen scroll>
      <Controller
        control={control}
        name="email"
        render={({ field: { onChange, onBlur, value } }) => (
          <TextInput label="Email" autoCapitalize="none" onBlur={onBlur} onChangeText={onChange} value={value} error={errors.email?.message} />
        )}
      />
      <Controller
        control={control}
        name="token"
        render={({ field: { onChange, onBlur, value } }) => (
          <TextInput label="Verification code" onBlur={onBlur} onChangeText={onChange} value={value} error={errors.token?.message} />
        )}
      />
      <Button title="Verify" onPress={() => void handleSubmit(onSubmit)()} loading={isSubmitting} fullWidth style={{ marginTop: 16 }} />
    </Screen>
  );
}