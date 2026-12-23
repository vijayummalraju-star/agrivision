import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, BackHandler, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router, useNavigation } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { pushOnce } from '@/src/components/navigation/pushOnce';
import { openScanTab } from '@/src/components/scan/openScanTab';
import { Button } from '@/src/components/ui/Button';
import { DemoBanner } from '@/src/components/ui/DisclaimerBanner';
import { Notice } from '@/src/components/ui/Notice';
import { Screen } from '@/src/components/ui/Screen';
import { Text } from '@/src/components/ui/Text';
import { APP_CONFIG } from '@/src/constants/config';
import { cropEnglishName } from '@/src/constants/crops';
import { useLocale } from '@/src/hooks/useLocale';
import { scanKeys } from '@/src/hooks/useScans';
import { useTheme } from '@/src/hooks/useTheme';
import { queryClient } from '@/src/services/queryClient';
import { hasScanConsent } from '@/src/services/scanConsent';
import { EdgeFunctionError } from '@/src/services/functionErrors';
import { analyzePlantFromImage, type ScanStage } from '@/src/services/scans';
import { useAuthStore } from '@/src/store/authStore';
import { isCurrentScanPhoto, useScanSessionStore } from '@/src/store/scanSessionStore';
import { iconSize, spacing } from '@/src/theme';
import { errorMessageKey, ScanCancelledError } from '@/src/utils/errors';

const STAGES: ScanStage[] = ['preparing', 'uploading', 'analyzing'];

export default function AnalyzingScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const locale = useLocale();
  const navigation = useNavigation();
  const [stage, setStage] = useState<ScanStage>('preparing');
  const [errorKey, setErrorKey] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const controller = useRef<AbortController | null>(null);
  const started = useRef(false);
  const running = useRef(false);
  const cancelRequested = useRef(false);
  const mounted = useRef(true);

  // While a scan is running, Android back does not leave and does not cancel.
  // Cancel is the only exit. The error screen allows back. Logout and a finished
  // scan can still dismiss this screen; unmount aborts the request.
  const blockHardwareBack = !errorKey;

  const run = useCallback(async () => {
    if (running.current) return;
    running.current = true;
    const userId = useAuthStore.getState().user?.id;
    const session = useScanSessionStore.getState();
    if (!userId || !session.pendingUri || !isCurrentScanPhoto(session.owner)) {
      running.current = false;
      openScanTab();
      return;
    }

    if (!APP_CONFIG.demoMode && !hasScanConsent(userId)) {
      running.current = false;
      router.replace('/scan/preview');
      return;
    }
    const isCurrent = () => mounted.current && isCurrentScanPhoto(session.owner);
    const abort = new AbortController();
    const unsubscribe = useAuthStore.subscribe(() => {
      if (!isCurrent() || (!APP_CONFIG.demoMode && !hasScanConsent(userId))) abort.abort();
    });
    controller.current = abort;
    cancelRequested.current = false;
    setErrorKey(null);
    setCancelling(false);
    setStage('preparing');

    try {
      const result = await analyzePlantFromImage(
        {
          userId,
          localUri: session.pendingUri,
          mimeType: session.mimeType ?? undefined,
          width: session.width ?? undefined,
          height: session.height ?? undefined,
          extraPhotos: session.extraPhotos.map((photo) => ({
            uri: photo.uri,
            mimeType: photo.mimeType ?? undefined,
            width: photo.width ?? undefined,
            height: photo.height ?? undefined,
          })),
          plantId: session.plantId ?? undefined,
          userNotes: session.userNotes,
          // The AI is given the English crop name.
          cropType: cropEnglishName(session.cropType),
          locale,
          storagePath: session.uploadedPath ?? undefined,
          extraPaths: session.uploadedExtraPaths,
        },
        {
          onStage: setStage,
          signal: abort.signal,
          isCurrent,
          onUploaded: (path, extraPaths) => {
            if (isCurrent()) useScanSessionStore.getState().setUploadedPath(path, extraPaths);
          },
        },
      );
      void queryClient.invalidateQueries({ queryKey: scanKeys.all });
      if (!isCurrent()) return;
      useScanSessionStore.getState().setLastResult(result);
      // Leave only the tabs underneath, so "back" does not return to the photo.
      router.dismissAll();
      pushOnce(`/scan/result/${result.scanId}`);
    } catch (error) {
      // A failed scan may already be saved on the server; refresh History.
      void queryClient.invalidateQueries({ queryKey: scanKeys.all });
      if (!isCurrent()) return;
      if (error instanceof EdgeFunctionError && error.code === 'CONSENT_REQUIRED') {
        const { profile } = useAuthStore.getState();
        if (profile?.id === userId) {
          useAuthStore.getState().setProfile({ ...profile, ai_consent_at: null });
        }
        router.replace('/scan/preview');
        return;
      }
      if (error instanceof ScanCancelledError || abort.signal.aborted) {
        router.back();
        return;
      }
      setErrorKey(errorMessageKey(error, 'errors.scanFailed'));
    } finally {
      unsubscribe();
      running.current = false;
    }
  }, [locale]);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void run();
  }, [run]);

  useEffect(() => {
    navigation.setOptions({ gestureEnabled: false, headerShown: false });
  }, [navigation]);

  useEffect(() => {
    if (!blockHardwareBack) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => true);
    return () => subscription.remove();
  }, [blockHardwareBack]);

  useEffect(() => {
    mounted.current = true;
    return () => {
      // Logout or a completed navigation leaves this screen and stops the request.
      mounted.current = false;
      controller.current?.abort();
    };
  }, []);

  const cancel = () => {
    if (cancelRequested.current) return;
    cancelRequested.current = true;
    setCancelling(true);
    controller.current?.abort();
  };

  if (errorKey) {
    return (
      <Screen scroll>
        <View style={styles.center}>
          <Ionicons name="alert-circle-outline" size={iconSize.xl} color={colors.error} accessibilityElementsHidden />
          <Text variant="title" style={styles.centerText}>
            {t('scan.failedTitle')}
          </Text>
          <Notice tone="error" message={t(errorKey)} />
          <Text secondary variant="bodySmall" style={styles.centerText}>
            {t('scan.failedNoResult')}
          </Text>
          <Button title={t('common.retry')} onPress={() => run()} fullWidth />
          <Button title={t('common.back')} variant="outline" onPress={() => router.back()} fullWidth />
        </View>
      </Screen>
    );
  }

  const activeIndex = STAGES.indexOf(stage);

  return (
    <Screen scroll>
      <View style={styles.center}>
        {APP_CONFIG.demoMode ? <DemoBanner /> : null}
        <ActivityIndicator size="large" color={colors.primary} accessibilityLabel={t('common.loading')} />
        <Text variant="title" style={styles.centerText} accessibilityLiveRegion="polite">
          {t(`scan.stages.${stage}`)}
        </Text>

        <View style={styles.steps}>
          {STAGES.map((item, index) => {
            const done = index < activeIndex;
            const active = index === activeIndex;
            return (
              <View key={item} style={styles.step}>
                <Ionicons
                  name={done ? 'checkmark-circle' : active ? 'ellipse' : 'ellipse-outline'}
                  size={iconSize.sm}
                  color={done || active ? colors.primary : colors.border}
                  accessibilityElementsHidden
                />
                <Text variant="bodySmall" secondary={!done && !active} style={styles.stepText}>
                  {t(`scan.stages.${item}`)}
                </Text>
              </View>
            );
          })}
        </View>

        <Text secondary variant="bodySmall" style={styles.centerText}>
          {t('scan.keepOpen')}
        </Text>
        <Button
          title={t('common.cancel')}
          variant="outline"
          onPress={cancel}
          loading={cancelling}
          fullWidth
        />
        {stage === 'analyzing' ? (
          <Text secondary variant="caption" style={styles.centerText}>
            {t('scan.cancelNote')}
          </Text>
        ) : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { gap: spacing.lg, paddingVertical: spacing.xl },
  centerText: { textAlign: 'center' },
  steps: { gap: spacing.sm, alignSelf: 'stretch' },
  step: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  stepText: { flex: 1, minWidth: 0 },
});
