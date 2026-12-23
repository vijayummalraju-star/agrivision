import { useCallback, useEffect, useRef, useState } from 'react';
import { router, useFocusEffect } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { pushOnce } from '@/src/components/navigation/pushOnce';
import { ExtraPhotos } from '@/src/components/scan/ExtraPhotos';
import { ImagePreview } from '@/src/components/scan/ImagePreview';
import { openScanTab } from '@/src/components/scan/openScanTab';
import { Button } from '@/src/components/ui/Button';
import { Checkbox } from '@/src/components/ui/Checkbox';
import { ChipGroup } from '@/src/components/ui/ChipGroup';
import { DemoBanner } from '@/src/components/ui/DisclaimerBanner';
import { LinkText } from '@/src/components/ui/LinkText';
import { Notice } from '@/src/components/ui/Notice';
import { OfflineBanner } from '@/src/components/ui/OfflineBanner';
import { Screen } from '@/src/components/ui/Screen';
import { Text } from '@/src/components/ui/Text';
import { TextInput } from '@/src/components/ui/TextInput';
import { APP_CONFIG } from '@/src/constants/config';
import { CROPS } from '@/src/constants/crops';
import { useAiConsent } from '@/src/hooks/useAiConsent';
import { useNetwork } from '@/src/hooks/useNetwork';
import { usePlants } from '@/src/hooks/usePlants';
import { MAX_SCAN_NOTES } from '@/src/schemas/scan';
import { deleteLocalImage, persistDraftImage } from '@/src/services/image';
import { enqueueOfflineScan } from '@/src/services/offline';
import type { LocalPhoto } from '@/src/services/scans';
import { useOfflineStore } from '@/src/store/offlineStore';
import { isCurrentScanPhoto, type ScanOwner, useScanSessionStore } from '@/src/store/scanSessionStore';
import { spacing } from '@/src/theme';
import { errorMessageKey } from '@/src/utils/errors';
import { cropKeyFromValue } from '@/src/utils/format';

export default function PreviewScreen() {
  const { t } = useTranslation();
  const session = useScanSessionStore();
  const { isConnected } = useNetwork();
  const plants = usePlants();
  const consent = useAiConsent();
  const [agreedPhoto, setAgreedPhoto] = useState<ScanOwner | null>(null);
  const [consentError, setConsentError] = useState(false);
  const [pendingAction, setPendingAction] = useState<'analyze' | 'draft' | null>(null);
  const [errorKey, setErrorKey] = useState<string | null>(null);
  const actionLock = useRef<'analyze' | 'draft' | null>(null);
  const actionGeneration = useRef(0);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  // Leaving this screen (back, or the analysis screen covering it) cancels a
  // tap that has not navigated yet and unlocks the buttons for the return.
  useFocusEffect(
    useCallback(() => {
      return () => {
        actionGeneration.current += 1;
        actionLock.current = null;
        setPendingAction(null);
      };
    }, []),
  );

  const { owner, pendingUri: uri } = session;
  if (!uri || !isCurrentScanPhoto(owner)) return session.holdRoute ? null : <ReturnToScanTab />;

  // Demo mode never sends the photo anywhere, so it needs no connection.
  const offline = !isConnected && !APP_CONFIG.demoMode;
  const needsConsent = !consent.hasConsent && !APP_CONFIG.demoMode;
  const agreed = agreedPhoto === owner;

  const cropOptions = CROPS.map((crop) => ({ value: crop.key, label: t(`crops.${crop.key}`) }));
  const plantOptions = (plants.data ?? []).map((plant) => ({ value: plant.id, label: plant.name }));

  const choosePlant = (plantId: string | null) => {
    if (!isCurrentScanPhoto(owner)) return;
    session.setPlantId(plantId);
    const plant = plants.data?.find((item) => item.id === plantId);
    const plantCrop = cropKeyFromValue(plant?.crop_type);
    if (plantCrop && !session.cropType) session.setCropType(plantCrop);
  };

  const confirmConsent = async (): Promise<boolean> => {
    if (!isCurrentScanPhoto(owner)) return false;
    if (!needsConsent) return true;
    if (!agreed) {
      setConsentError(true);
      return false;
    }
    await consent.grant();
    return true;
  };

  const releaseAction = () => {
    actionLock.current = null;
    if (mounted.current) setPendingAction(null);
  };

  const analyze = async () => {
    if (actionLock.current || !isCurrentScanPhoto(owner)) return;
    actionLock.current = 'analyze';
    const generation = actionGeneration.current;
    setPendingAction('analyze');
    setErrorKey(null);
    try {
      const agreedToSend = await confirmConsent();
      if (actionGeneration.current !== generation) return;
      if (!agreedToSend || !mounted.current || !isCurrentScanPhoto(owner)) {
        releaseAction();
        return;
      }
      pushOnce('/scan/analyzing');
    } catch (error) {
      if (actionGeneration.current !== generation) return;
      if (mounted.current) setErrorKey(errorMessageKey(error, 'errors.scanFailed'));
      releaseAction();
    }
  };

  const saveDraft = async () => {
    if (actionLock.current || !isCurrentScanPhoto(owner)) return;
    actionLock.current = 'draft';
    const generation = actionGeneration.current;
    const canContinue = () =>
      mounted.current && actionGeneration.current === generation && isCurrentScanPhoto(owner);
    setPendingAction('draft');
    setErrorKey(null);
    let unsavedPhotos: string[] = [];
    try {
      const agreedToSend = await confirmConsent();
      if (!agreedToSend || !canContinue()) return;
      // Copy the photo into app storage so the draft survives until it is sent.
      const localUri = await persistDraftImage(uri);
      unsavedPhotos.push(localUri);
      const extraPhotos: LocalPhoto[] = [];
      for (const [index, photo] of session.extraPhotos.entries()) {
        const copy = await persistDraftImage(photo.uri, index + 1);
        unsavedPhotos.push(copy);
        extraPhotos.push({
          uri: copy,
          mimeType: photo.mimeType ?? undefined,
          width: photo.width ?? undefined,
          height: photo.height ?? undefined,
        });
      }
      if (!canContinue()) return;
      await enqueueOfflineScan({
        userId: owner.userId,
        localUri,
        mimeType: session.mimeType ?? undefined,
        width: session.width ?? undefined,
        height: session.height ?? undefined,
        extraPhotos: extraPhotos.length > 0 ? extraPhotos : undefined,
        plantId: session.plantId ?? undefined,
        userNotes: session.userNotes.trim() || undefined,
        cropType: session.cropType ?? undefined,
      }, canContinue);
      unsavedPhotos = [];
      await useOfflineStore.getState().refreshQueue(owner.userId);
      if (!canContinue()) return;
      session.finishAndLeave();
      // Close the scan screens and show the draft in History.
      router.dismissAll();
      router.navigate('/(tabs)/history');
    } catch (error) {
      if (canContinue()) setErrorKey(errorMessageKey(error, 'errors.draftFailed'));
    } finally {
      unsavedPhotos.forEach((uri) => deleteLocalImage(uri));
      if (actionGeneration.current === generation) releaseAction();
    }
  };

  const actions = (
    <View style={styles.actions}>
      {errorKey ? <Notice tone="error" message={t(errorKey)} /> : null}
      {offline ? (
        <>
          <Notice message={t('scan.offlineExplain')} />
          <Button
            title={t('scan.saveDraft')}
            onPress={() => saveDraft()}
            loading={pendingAction === 'draft'}
            disabled={pendingAction !== null}
            fullWidth
          />
        </>
      ) : (
        <Button
          title={t('scan.analyze')}
          onPress={() => analyze()}
          loading={pendingAction === 'analyze'}
          disabled={pendingAction !== null}
          fullWidth
        />
      )}
      <Button
        title={t('scan.chooseAnother')}
        variant="outline"
        onPress={() => router.back()}
        disabled={pendingAction !== null}
        fullWidth
      />
    </View>
  );

  return (
    <Screen scroll footer={actions}>
      {APP_CONFIG.demoMode ? <DemoBanner /> : null}
      <OfflineBanner />
      <ImagePreview uri={uri} imageWidth={session.width} imageHeight={session.height} />
      <ExtraPhotos disabled={pendingAction !== null} />

      <ChipGroup
        label={t('scan.cropLabel')}
        options={cropOptions}
        value={cropOptions.find((option) => option.value === session.cropType)?.value ?? null}
        onChange={(value) => { if (isCurrentScanPhoto(owner)) session.setCropType(value); }}
        allowNone
      />

      {plantOptions.length > 0 ? (
        <ChipGroup
          label={t('scan.plantLabel')}
          options={plantOptions}
          value={session.plantId}
          onChange={choosePlant}
          allowNone
        />
      ) : null}

      <TextInput
        label={t('scan.notesLabel')}
        placeholder={t('scan.notesPlaceholder')}
        hint={t('scan.notesCount', { used: session.userNotes.length, max: MAX_SCAN_NOTES })}
        value={session.userNotes}
        onChangeText={(value) => { if (isCurrentScanPhoto(owner)) session.setNotes(value); }}
        multiline
        maxLength={MAX_SCAN_NOTES}
      />

      {needsConsent ? (
        <View style={styles.consent}>
          <Text variant="label">{t('consent.title')}</Text>
          <Text variant="bodySmall">{t('consent.body')}</Text>
          <Checkbox
            checked={agreed}
            onChange={(value) => {
              setAgreedPhoto(value ? owner : null);
              setConsentError(false);
            }}
            label={t('consent.agree')}
            error={consentError ? t('consent.required') : undefined}
          />
          <LinkText inline label={t('titles.privacy')} onPress={() => pushOnce('/legal/privacy')} />
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  consent: { gap: spacing.sm },
  actions: { gap: spacing.md },
});

/** A preview with no photo should land on the Scan tab, not a second capture screen. */
function ReturnToScanTab() {
  useEffect(() => {
    openScanTab();
  }, []);
  return null;
}
