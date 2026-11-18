import { useState } from 'react';
import { Alert } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Screen } from '@/src/components/ui/Screen';
import { Text } from '@/src/components/ui/Text';
import { DisclaimerBanner } from '@/src/components/ui/DisclaimerBanner';
import { ScanButton } from '@/src/components/scan/ScanButton';
import { useScanSessionStore } from '@/src/store/scanSessionStore';

export default function CaptureScreen() {
  const { t } = useTranslation();
  const setPending = useScanSessionStore((s) => s.setPending);
  const [busy, setBusy] = useState(false);

  const pick = async (source: 'camera' | 'gallery') => {
    setBusy(true);
    try {
      if (source === 'camera') {
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (!permission.granted) {
          Alert.alert('Camera permission', 'Allow camera access to scan plants.');
          return;
        }
        const result = await ImagePicker.launchCameraAsync({
          mediaTypes: ['images'],
          quality: 1,
          allowsEditing: false,
        });
        if (result.canceled || !result.assets[0]) return;
        const asset = result.assets[0];
        setPending(asset.uri, asset.mimeType ?? 'image/jpeg');
        router.push('/scan/preview');
        return;
      }

      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Photos permission', 'Allow photo library access to choose an image.');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 1,
      });
      if (result.canceled || !result.assets[0]) return;
      const asset = result.assets[0];
      setPending(asset.uri, asset.mimeType ?? 'image/jpeg');
      router.push('/scan/preview');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen scroll>
      <Text variant="subtitle" style={{ marginBottom: 12 }}>
        {t('home.scanCta')}
      </Text>
      <DisclaimerBanner />
      <ScanButton
        cameraLabel={t('scan.camera')}
        galleryLabel={t('scan.gallery')}
        onCamera={() => !busy && void pick('camera')}
        onGallery={() => !busy && void pick('gallery')}
      />
    </Screen>
  );
}