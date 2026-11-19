import { Stack } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { stackHeaderOptions } from '@/src/components/navigation/stackHeaderOptions';
import { useTheme } from '@/src/hooks/useTheme';

export default function AuthLayout() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  return (
    <Stack screenOptions={stackHeaderOptions(colors, t('common.back'))}>
      <Stack.Screen name="login" dangerouslySingular options={{ title: t('auth.login') }} />
      <Stack.Screen name="register" dangerouslySingular options={{ title: t('auth.register') }} />
      <Stack.Screen name="forgot-password" dangerouslySingular options={{ title: t('auth.forgotTitle') }} />
      <Stack.Screen name="verify" dangerouslySingular options={{ title: t('auth.verifyTitle') }} />
      <Stack.Screen name="reset-password" dangerouslySingular options={{ title: t('auth.resetTitle') }} />
    </Stack>
  );
}
