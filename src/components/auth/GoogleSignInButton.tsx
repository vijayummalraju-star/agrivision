import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Button } from '@/src/components/ui/Button';
import { Notice } from '@/src/components/ui/Notice';
import { Text } from '@/src/components/ui/Text';
import { useAuth } from '@/src/hooks/useAuth';
import { spacing } from '@/src/theme';
import { errorMessageKey } from '@/src/utils/errors';

type Props = {
  /** Shown under the button on the registration screen. */
  terms?: string;
};

/** Starts Google sign-in. The session is created only from a PKCE code. */
export function GoogleSignInButton({ terms }: Props) {
  const { t } = useTranslation();
  const { signInWithGoogle } = useAuth();
  const [failureKey, setFailureKey] = useState<string | null>(null);

  const onPress = async () => {
    setFailureKey(null);
    try {
      await signInWithGoogle();
    } catch (error) {
      setFailureKey(errorMessageKey(error, 'errors.googleSignInFailed'));
    }
  };

  return (
    <View style={styles.wrap}>
      {failureKey ? <Notice tone="error" message={t(failureKey)} /> : null}
      <Button title={t('auth.continueWithGoogle')} variant="outline" onPress={onPress} fullWidth />
      {terms ? (
        <Text secondary variant="bodySmall">
          {terms}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.md },
});
