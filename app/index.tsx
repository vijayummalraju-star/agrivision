import { useEffect, useState } from 'react';
import { Redirect } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Loading } from '@/src/components/ui/Loading';
import { APP_CONFIG } from '@/src/constants/config';
import { useAuth } from '@/src/hooks/useAuth';

export default function Index() {
  const { isAuthenticated, initialized } = useAuth();
  const [onboardingDone, setOnboardingDone] = useState<boolean | null>(null);

  useEffect(() => {
    void AsyncStorage.getItem(APP_CONFIG.onboardingKey).then((v) => {
      setOnboardingDone(v === '1');
    });
  }, []);

  if (!initialized || onboardingDone === null) {
    return <Loading />;
  }

  if (!onboardingDone) {
    return <Redirect href="/onboarding" />;
  }

  if (!isAuthenticated) {
    return <Redirect href="/(auth)/login" />;
  }

  return <Redirect href="/(tabs)" />;
}