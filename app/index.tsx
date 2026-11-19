import { useEffect, useState } from 'react';
import { Redirect } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { entryHref } from '@/src/components/navigation/authRedirect';
import { Loading } from '@/src/components/ui/Loading';
import { Screen } from '@/src/components/ui/Screen';
import { APP_CONFIG } from '@/src/constants/config';
import { useAuthStore } from '@/src/store/authStore';

/** Entry point: onboarding on first launch, then sign-in or the main tabs. */
export default function Index() {
  const signedIn = useAuthStore((s) => Boolean(s.session));
  const passwordRecovery = useAuthStore((s) => s.passwordRecovery);
  const [onboardingDone, setOnboardingDone] = useState<boolean | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(APP_CONFIG.onboardingKey)
      .then((value) => setOnboardingDone(value === '1'))
      .catch(() => setOnboardingDone(false));
  }, []);

  if (onboardingDone === null) {
    return (
      <Screen padded={false}>
        <Loading />
      </Screen>
    );
  }
  return <Redirect href={entryHref({ signedIn, passwordRecovery, onboardingDone })} />;
}
