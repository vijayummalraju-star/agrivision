import { Link, router } from 'expo-router';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Alert, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Screen } from '@/src/components/ui/Screen';
import { Text } from '@/src/components/ui/Text';
import { TextInput } from '@/src/components/ui/TextInput';
import { Button } from '@/src/components/ui/Button';
import { registerSchema, type RegisterInput } from '@/src/schemas/auth';
import { useAuth } from '@/src/hooks/useAuth';
import { spacing } from '@/src/theme';

export default function RegisterScreen() {
  const { t } = useTranslation();
  const { register: registerUser } = useAuth();
  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterInput>({ resolver: zodResolver(registerSchema) });

  const onSubmit = async (values: RegisterInput) => {
    try {
      await registerUser(values.email, values.password, values.displayName);
      router.push({ pathname: '/(auth)/verify', params: { email: values.email } });
    } catch (e) {
      Alert.alert('Registration failed', e instanceof Error ? e.message : 'Please try again');
    }
  };

  return (
    <Screen scroll>
      <View style={styles.header}>
        <Text variant="title">{t('auth.register')}</Text>
      </View>
      <View style={styles.form}>
        <Controller
          control={control}
          name="displayName"
          render={({ field: { onChange, onBlur, value } }) => (
            <TextInput label={t('auth.displayName')} onBlur={onBlur} onChangeText={onChange} value={value} error={errors.displayName?.message} />
          )}
        />
        <Controller
          control={control}
          name="email"
          render={({ field: { onChange, onBlur, value } }) => (
            <TextInput label={t('auth.email')} autoCapitalize="none" keyboardType="email-address" onBlur={onBlur} onChangeText={onChange} value={value} error={errors.email?.message} />
          )}
        />
        <Controller
          control={control}
          name="password"
          render={({ field: { onChange, onBlur, value } }) => (
            <TextInput label={t('auth.password')} secureTextEntry onBlur={onBlur} onChangeText={onChange} value={value} error={errors.password?.message} />
          )}
        />
        <Controller
          control={control}
          name="confirmPassword"
          render={({ field: { onChange, onBlur, value } }) => (
            <TextInput label={t('auth.confirmPassword')} secureTextEntry onBlur={onBlur} onChangeText={onChange} value={value} error={errors.confirmPassword?.message} />
          )}
        />
        <Button title={t('auth.register')} onPress={() => void handleSubmit(onSubmit)()} loading={isSubmitting} fullWidth />
      </View>
      <Link href="/(auth)/login" asChild>
        <Text style={styles.link}>{t('auth.hasAccount')}</Text>
      </Link>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { marginBottom: spacing.lg },
  form: { gap: spacing.lg },
  link: { marginTop: spacing.lg, color: '#2E7D32', fontWeight: '600' },
});