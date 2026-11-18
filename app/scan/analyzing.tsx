import { useEffect } from 'react';
import { Alert } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Screen } from '@/src/components/ui/Screen';
import { Loading } from '@/src/components/ui/Loading';
import { Text } from '@/src/components/ui/Text';
import { useAnalyzePlant } from '@/src/hooks/useScans';
import { useScanSessionStore } from '@/src/store/scanSessionStore';

export default function AnalyzingScreen() {
  const { t } = useTranslation();
  const analyze = useAnalyzePlant();
  const uri = useScanSessionStore((s) => s.pendingUri);
  const mimeType = useScanSessionStore((s) => s.mimeType);
  const plantId = useScanSessionStore((s) => s.plantId);
  const userNotes = useScanSessionStore((s) => s.userNotes);
  const setLastResult = useScanSessionStore((s) => s.setLastResult);

  useEffect(() => {
    if (!uri) {
      router.replace('/scan/capture');
      return;
    }

    analyze.mutate(
      {
        localUri: uri,
        mimeType: mimeType ?? undefined,
        plantId: plantId ?? undefined,
        userNotes: userNotes ?? undefined,
      },
      {
        onSuccess: (result) => {
          setLastResult(result);
          router.replace(`/scan/result/${result.scanId}`);
        },
        onError: (error) => {
          Alert.alert('Analysis failed', error instanceof Error ? error.message : 'Please try again', [
            { text: 'Back', onPress: () => router.replace('/scan/preview') },
          ]);
        },
      },
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <Screen>
      <Loading message={t('scan.analyzing')} />
      <Text secondary style={{ textAlign: 'center', marginTop: 16 }}>
        Keep the app open while we upload and analyze your photo.
      </Text>
    </Screen>
  );
}