import { useRef, useState } from 'react';
import { Platform, Share, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { ImagePreview } from '@/src/components/scan/ImagePreview';
import { openScanTab } from '@/src/components/scan/openScanTab';
import { ReadScanResult } from '@/src/components/scan/ReadScanResult';
import { ResultNextSteps } from '@/src/components/scan/ResultNextSteps';
import { ScanPhoto } from '@/src/components/scan/ScanPhoto';
import { ResultBody } from '@/src/components/scan/ResultBody';
import { getResultSpeechLocale } from '@/src/components/scan/resultSpeech';
import { ScanFeedback } from '@/src/components/scan/ScanFeedback';
import { Button } from '@/src/components/ui/Button';
import { ChipGroup } from '@/src/components/ui/ChipGroup';
import { DemoBanner } from '@/src/components/ui/DisclaimerBanner';
import { EmptyState } from '@/src/components/ui/EmptyState';
import { ErrorState } from '@/src/components/ui/ErrorState';
import { Loading } from '@/src/components/ui/Loading';
import { Notice } from '@/src/components/ui/Notice';
import { Screen } from '@/src/components/ui/Screen';
import { Text } from '@/src/components/ui/Text';
import { useLocale } from '@/src/hooks/useLocale';
import {
  useDeleteScan,
  useRetryScan,
  useScan,
  useScanImageUrl,
  useScanResult,
} from '@/src/hooks/useScans';
import { useScanTranslation } from '@/src/hooks/useScanTranslation';
import { SUPPORTED_LOCALES } from '@/src/i18n';
import { analyzePlantResponseSchema } from '@/src/schemas/aiResult';
import { EdgeFunctionError } from '@/src/services/functionErrors';
import { isCurrentScanOwner, useScanSessionStore } from '@/src/store/scanSessionStore';
import { spacing } from '@/src/theme';
import type { AnalyzePlantResponse } from '@/src/types/ai';
import { errorMessageKey } from '@/src/utils/errors';
import { formatDateTime } from '@/src/utils/format';
import { isScanRunning } from '@/src/utils/scanStatus';
import { showAlert } from '@/src/utils/alert';

function scanAnother() {
  openScanTab();
}

export default function ScanResultScreen() {
  const { t, i18n } = useTranslation();
  const locale = useLocale();
  const { id } = useLocalSearchParams<{ id: string }>();
  const isDemoId = Boolean(id?.startsWith('demo-'));
  const scanId = isDemoId ? undefined : id;

  const sessionResult = useScanSessionStore((s) =>
    isCurrentScanOwner(s.owner) && s.lastResult?.scanId === id ? s.lastResult : null,
  );
  const localUri = useScanSessionStore((s) => s.pendingUri);
  const localExtras = useScanSessionStore((s) => s.extraPhotos);

  const scan = useScan(scanId);
  // The time of the last answer is used, so this changes only when data arrives.
  const running = !sessionResult && isScanRunning(scan.data, scan.dataUpdatedAt);
  const stored = useScanResult(scanId, running);
  const translation = useScanTranslation(scanId);
  const image = useScanImageUrl(sessionResult ? null : scan.data?.storage_path);
  const remove = useDeleteScan();
  const retry = useRetryScan();
  const [actionErrorKey, setActionErrorKey] = useState<string | null>(null);
  const [sharing, setSharing] = useState(false);
  const shareLock = useRef(false);
  const confirming = useRef(false);
  const photoWidth = useScanSessionStore((s) => s.width);
  const photoHeight = useScanSessionStore((s) => s.height);

  // Stored payloads are validated again before anything is shown.
  const parsed = stored.data ? analyzePlantResponseSchema.safeParse(stored.data.payload) : null;
  const analysis: AnalyzePlantResponse | null =
    sessionResult?.analysis ?? (parsed?.success ? parsed.data : null);
  const isDemo = Boolean(sessionResult?.isDemo) || isDemoId;

  const confirmDelete = () => {
    if (!scanId || confirming.current || remove.isPending) return;
    confirming.current = true;
    showAlert(t('history.deleteTitle'), t('history.deleteBody'), [
      { text: t('common.cancel'), style: 'cancel', onPress: () => { confirming.current = false; } },
      {
        text: t('common.delete'),
        style: 'destructive',
        onPress: () => {
          confirming.current = false;
          setActionErrorKey(null);
          remove.mutate(scanId, {
            onSuccess: () => {
              if (router.canGoBack()) router.back();
              else router.replace('/(tabs)/history');
            },
            onError: (error) => setActionErrorKey(errorMessageKey(error, 'errors.deleteFailed')),
          });
        },
      },
    ], { onDismiss: () => { confirming.current = false; } });
    if (Platform.OS === 'web') confirming.current = false;
  };

  const share = async (shared: AnalyzePlantResponse, t: TFunction) => {
    if (shareLock.current) return;
    shareLock.current = true;
    setSharing(true);
    const lines = [
      isDemo ? t('demo.title') : null,
      `${t('app.name')} – ${t('share.heading')}`,
      `${t('share.plant')}: ${shared.plantName ?? t('result.unknownPlant')}`,
      `${t('share.assessment')}: ${t(`assessment.${shared.assessmentStatus}`)}`,
      ...shared.issues.map((issue) => `• ${issue.name}: ${issue.description}`),
      shared.careSuggestions.length > 0 ? `${t('result.careTitle')}:` : null,
      ...shared.careSuggestions.map((tip) => `• ${tip}`),
      '',
      t('disclaimer.educational'),
    ].filter((line): line is string => line !== null);
    try {
      await Share.share({ message: lines.join('\n') });
    } catch {
      setActionErrorKey('errors.shareFailed');
    } finally {
      shareLock.current = false;
      setSharing(false);
    }
  };

  if (isDemoId && !sessionResult) {
    return (
      <Screen>
        <EmptyState
          title={t('result.demoGone')}
          actionLabel={t('result.scanAnother')}
          onAction={scanAnother}
          icon="flask-outline"
        />
      </Screen>
    );
  }

  if (!analysis && (scan.isLoading || stored.isLoading)) {
    return <Loading message={t('common.loading')} />;
  }

  if (!analysis && (scan.isError || stored.isError)) {
    return (
      <Screen>
        <ErrorState
          message={t(errorMessageKey(scan.error ?? stored.error, 'errors.loadFailed'))}
          onRetry={() => {
            void scan.refetch();
            void stored.refetch();
          }}
        />
      </Screen>
    );
  }

  const scanRow = scan.data ?? null;

  if (!analysis && (!scanRow || scanRow.status === 'deleted')) {
    return (
      <Screen>
        <EmptyState title={t('errors.scanNotFound')} icon="search-outline" />
      </Screen>
    );
  }

  const imageUri = sessionResult ? localUri : (image.data ?? null);

  if (!analysis && scanRow) {
    const failed = scanRow.status === 'failed';
    const stale = !failed && !running && !stored.isFetching;
    const reasonKey = failed
      ? errorMessageKey(new EdgeFunctionError('', scanRow.error_message, 500), 'errors.scanFailed')
      : stored.data
        ? 'errors.aiInvalid'
        : stale
          ? 'result.stale'
          : 'result.processing';

    return (
      <Screen scroll>
        <ImagePreview
          uri={imageUri}
          loading={image.isLoading}
          imageWidth={sessionResult ? photoWidth : undefined}
          imageHeight={sessionResult ? photoHeight : undefined}
        />
        <Text variant="title">{t(failed || stale ? 'scan.failedTitle' : 'result.pendingTitle')}</Text>
        <Text secondary variant="caption">
          {formatDateTime(scanRow.created_at, locale)}
        </Text>
        <Notice tone={failed || stale ? 'error' : 'info'} message={t(reasonKey)} />
        {failed ? (
          <Text secondary variant="bodySmall">
            {t('scan.failedNoResult')}
          </Text>
        ) : null}
        {retry.isError ? (
          <Notice tone="error" message={t(errorMessageKey(retry.error, 'errors.scanFailed'))} />
        ) : null}
        {actionErrorKey ? <Notice tone="error" message={t(actionErrorKey)} /> : null}

        {failed || stale ? (
          <Button
            title={t('result.retry')}
            onPress={() => retry.mutate(scanRow)}
            loading={retry.isPending}
            fullWidth
          />
        ) : (
          <Button
            title={t('common.refresh')}
            onPress={() => {
              void scan.refetch();
              void stored.refetch();
            }}
            loading={scan.isFetching || stored.isFetching}
            fullWidth
          />
        )}
        <Button title={t('result.scanAnother')} variant="outline" onPress={scanAnother} fullWidth />
        <Button
          title={t('common.delete')}
          variant="danger"
          onPress={confirmDelete}
          loading={remove.isPending}
          disabled={retry.isPending}
          fullWidth
        />
      </Screen>
    );
  }

  if (!analysis) return null;

  const sourceLocale = getResultSpeechLocale(analysis, locale, isDemo);
  const shown = translation.translation ?? analysis;
  // Until a language is picked, headings stay in the app language.
  const shownLocale = translation.translation ? translation.chosen : translation.chosen ? sourceLocale : null;
  const extraPhotos = sessionResult
    ? localExtras.map((photo) => ({ key: photo.uri, localUri: photo.uri }))
    : (scanRow?.extra_paths ?? []).map((path) => ({ key: path, storagePath: path }));

  return (
    <Screen scroll>
      {isDemo ? <DemoBanner /> : null}
      <ImagePreview
        uri={imageUri}
        loading={image.isLoading}
        imageWidth={sessionResult ? photoWidth : undefined}
        imageHeight={sessionResult ? photoHeight : undefined}
      />
      {extraPhotos.length > 0 ? (
        <View style={styles.extras}>
          {extraPhotos.map(({ key: photoKey, ...source }, index) => (
            <ScanPhoto
              key={photoKey}
              {...source}
              label={t('scan.extraPhotoLabel', { number: index + 2 })}
              size={112}
            />
          ))}
        </View>
      ) : null}
      {scanRow ? (
        <Text secondary variant="caption">
          {formatDateTime(scanRow.created_at, locale)}
        </Text>
      ) : null}

      {!isDemo && scanId ? (
        <View style={styles.actions}>
          <ChipGroup
            label={t('result.languageLabel')}
            options={SUPPORTED_LOCALES.map((item) => ({ value: item.code, label: item.label }))}
            value={translation.chosen ?? sourceLocale}
            onChange={(value) => value && void translation.choose(value, sourceLocale)}
          />
          {translation.loading ? <Notice message={t('result.translating')} /> : null}
          {translation.errorKey ? <Notice tone="error" message={t(translation.errorKey)} /> : null}
          {translation.translation ? (
            <Text secondary variant="caption">
              {t('result.translatedNote')}
            </Text>
          ) : null}
        </View>
      ) : null}

      <ReadScanResult
        key={`${id}-${shownLocale ?? sourceLocale}`}
        analysis={shown}
        appLocale={shownLocale ?? locale}
        isDemo={isDemo}
      />
      <ResultBody analysis={shown} locale={shownLocale ?? undefined} />
      {isDemo ? null : (
        <ResultNextSteps
          analysis={analysis}
          plantId={scanRow?.plant_id}
          cropType={scanRow?.crop_type}
        />
      )}

      {actionErrorKey ? <Notice tone="error" message={t(actionErrorKey)} /> : null}

      <View style={styles.actions}>
        <Button
          title={t('result.share')}
          variant="secondary"
          onPress={() => share(shown, shownLocale ? i18n.getFixedT(shownLocale) : t)}
          loading={sharing}
          fullWidth
        />
        <Button title={t('result.scanAnother')} onPress={scanAnother} fullWidth />
      </View>

      {!isDemo && scanId ? (
        <>
          <ScanFeedback scanId={scanId} title={t('feedback.scanTitle')} />
          <Button
            title={t('result.delete')}
            variant="danger"
            onPress={confirmDelete}
            loading={remove.isPending}
            fullWidth
          />
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  actions: { gap: spacing.md },
  extras: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
});
