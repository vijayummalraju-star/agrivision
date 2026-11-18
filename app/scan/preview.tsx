import { router } from 'expo-router';
import { Alert, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Screen } from '@/src/components/ui/Screen';
import { Button } from '@/src/components/ui/Button';
import { TextInput } from '@/src/components/ui/TextInput';
import { ImagePreview } from '@/src/components/scan/ImagePreview';
import { useScanSessionStore } from '@/src/store/scanSessionStore';
import { useNetwork } from '@/src/hooks/useNetwork';
import { enqueueOfflineScan } from '@/src/services/offline';
import { spacing } from '@/src/theme';

export default function PreviewScreen() {
  const { t } = useTranslation();
  const uri = useScanSessionStore((s) => s.pendingUri);
  const mimeType = useScanSessionStore((s) => s.mimeType);
  const plantId = useScanSessionStore((s) => s.plantId);
  const userNotes = useScanSessionStore((s) => s.userNotes);
  const setNotes = useScanSessionStore((s) => s.setNotes);
  const { isConnected } = useNetwork();

  if (!uri) {
    router.replace('/scan/capture');
    return null;
  }

  const analyze = async () => {
    if (!isConnected) {
      await enqueueOfflineScan({
        localUri: uri,
        mimeType: mimeType ?? undefined,
        plantId: plantId ?? undefined,
        userNotes: userNotes ?? undefined,
      });
      Alert.alert('Offline', t('scan.offlineQueued'));
      router.replace('/(tabs)/history');
      return;
    }
    router.push('/scan/analyzing');
  };

  return (
    <Screen scroll>
      <ImagePreview uri={uri} />
      <View style={styles.block}>
        <TextInput
          label="Notes (optional)"
          placeholder="e.g. lower leaves, after rain"
          value={userNotes ?? ''}
          onChangeText={setNotes}
          multiline
          maxLength={500}
        />
        <Button title="Analyze photo" onPress={() => void analyze()} fullWidth />
        <Button title={t('common.cancel')} variant="outline" onPress={() => router.back()} fullWidth />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  block: { marginTop: spacing.lg, gap: spacing.md },
});