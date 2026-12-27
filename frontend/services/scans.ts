import { requireFreshScanConsent, requireScanConsent } from '@/src/services/scanConsent';
import { supabase } from '@/src/services/supabase';
import { APP_CONFIG } from '@/src/constants/config';
import { EDUCATIONAL_DISCLAIMER } from '@/src/constants/disclaimer';
import { analyzePlantResponseSchema } from '@/src/schemas/aiResult';
import type { AnalyzeRequestInput } from '@/src/schemas/scan';
import type { AnalyzePlantInvokeResult, AnalyzePlantResponse, AssessmentStatus } from '@/src/types/ai';
import type { Scan, ScanResultRow, ScanSummary } from '@/src/types/database';
import { validateAndCompressImage, type PreparedImage } from '@/src/services/image';
import { removePlantImage, uploadPlantImage } from '@/src/services/storage';
import { EdgeFunctionError, toEdgeFunctionError } from '@/src/services/functionErrors';
import { ScanCancelledError } from '@/src/utils/errors';
import type { LocaleCode } from '@/src/store/settingsStore';

/** Real steps of a scan, reported to the loading screen as they happen. */
export type ScanStage = 'preparing' | 'uploading' | 'analyzing';

export type ScanFilter = 'all' | AssessmentStatus | 'failed';

/**
 * Server replies returned before a scan row is inserted, so the upload can be
 * removed. `IMAGE_NOT_FOUND` and `UNAUTHORIZED` are included because this
 * function never sends a scan id: those replies mean the new object was not
 * attached to a scan.
 */
const NO_SCAN_CREATED = new Set([
  'RATE_LIMITED',
  'DAILY_LIMIT_REACHED',
  'PROMPT_REJECTED',
  'INVALID_REQUEST',
  'INVALID_IMAGE',
  'INVALID_JSON',
  'PLANT_NOT_FOUND',
  'IMAGE_NOT_FOUND',
  'FORBIDDEN_PATH',
  'UNAUTHORIZED',
  'CONSENT_REQUIRED',
]);

/** Sample result for demo mode. It is never saved and always labelled as a demo. */
function demoAnalysis(): AnalyzePlantInvokeResult {
  return {
    scanId: `demo-${Date.now()}`,
    isDemo: true,
    analysis: {
      schemaVersion: '1.0',
      plantName: 'Tomato (sample)',
      assessmentStatus: 'possible_issue',
      imageQuality: 'unknown',
      visibleSymptoms: ['Brown spots with yellow halos on lower leaves (sample text)'],
      issues: [
        {
          name: 'Leaf spot (educational example)',
          description:
            'Brown spots with yellow halos on lower leaves — a common pattern seen in humid conditions.',
          severityHint: 'medium',
          possibleCauses: ['Moisture on leaves', 'Poor airflow', 'Fungal pathogens'],
        },
      ],
      educationalNotes:
        'This demo shows how AgriVision presents possible issues. Your photo was not analyzed.',
      uncertaintyNote: 'This is sample data, not an assessment of your plant.',
      consultExpert: false,
      careSuggestions: [
        'Avoid overhead watering in the evening',
        'Remove heavily affected lower leaves',
        'Improve spacing for air circulation',
      ],
      disclaimer: EDUCATIONAL_DISCLAIMER,
      sourcesSuggested: ['Local agricultural extension office'],
    },
    model: { provider: 'demo', name: 'demo-mode' },
  };
}

/** Removes characters that have a special meaning in a search filter. */
export function sanitizeSearchTerm(term: string): string {
  return term
    .replace(/[%_,()"'\\*:]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 60);
}

/**
 * PostgREST `or` filter for history search. The value is quoted so a period
 * or other reserved character stays inside the search text.
 */
export function scanSearchFilter(term: string): string | null {
  const clean = sanitizeSearchTerm(term);
  if (!clean) return null;
  const quoted = `"%${clean.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}%"`;
  return ['plant_name', 'summary', 'crop_type']
    .map((column) => `${column}.ilike.${quoted}`)
    .join(',');
}

export async function listScansPage(params: {
  userId: string;
  page: number;
  pageSize?: number;
  search?: string;
  filter?: ScanFilter;
  plantId?: string;
}): Promise<Scan[]> {
  const pageSize = params.pageSize ?? APP_CONFIG.historyPageSize;
  const from = params.page * pageSize;

  let query = supabase
    .from('scans')
    .select('*')
    .eq('user_id', params.userId)
    .neq('status', 'deleted')
    .order('created_at', { ascending: false })
    .range(from, from + pageSize - 1);

  if (params.plantId) query = query.eq('plant_id', params.plantId);

  const filter = params.filter ?? 'all';
  if (filter === 'failed') query = query.eq('status', 'failed');
  else if (filter !== 'all') query = query.eq('assessment_status', filter);

  const searchFilter = params.search ? scanSearchFilter(params.search) : null;
  if (searchFilter) query = query.or(searchFilter);

  const { data, error } = await query;
  if (error) throw error;
  return data ?? [];
}

export async function listRecentScanSummaries(userId: string, limit: number): Promise<ScanSummary[]> {
  const { data, error } = await supabase
    .from('scans')
    .select('id, plant_name, crop_type, created_at, status, assessment_status, summary')
    .eq('user_id', userId)
    .neq('status', 'deleted')
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) throw error;
  return data ?? [];
}

export async function countScans(userId: string): Promise<number> {
  const { count, error } = await supabase
    .from('scans')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
    .neq('status', 'deleted');
  if (error) throw error;
  return count ?? 0;
}

export async function getScan(scanId: string): Promise<Scan | null> {
  const { data, error } = await supabase.from('scans').select('*').eq('id', scanId).maybeSingle();
  if (error) throw error;
  return data;
}

export async function getScanResult(scanId: string): Promise<ScanResultRow | null> {
  const { data, error } = await supabase
    .from('scan_results')
    .select('*')
    .eq('scan_id', scanId)
    .maybeSingle();
  if (error) throw error;
  return data;
}

async function invokeAnalyze(
  body: AnalyzeRequestInput,
  signal?: AbortSignal,
): Promise<AnalyzePlantInvokeResult> {
  const { data, error } = await supabase.functions.invoke('analyze-plant', {
    body,
    signal,
    timeout: APP_CONFIG.scanTimeoutMs,
  });
  if (signal?.aborted) throw new ScanCancelledError();
  if (error) throw await toEdgeFunctionError(error);

  const payload = data as {
    scanId?: unknown;
    analysis?: unknown;
    model?: { provider: string; name: string };
  } | null;

  const parsed = analyzePlantResponseSchema.safeParse(payload?.analysis);
  if (!parsed.success || typeof payload?.scanId !== 'string') {
    // Never show a result that does not match the contract.
    throw new EdgeFunctionError('Unexpected analysis format', 'AI_INVALID_RESPONSE', 502);
  }

  return { scanId: payload.scanId, analysis: parsed.data, model: payload.model, isDemo: false };
}

export type LocalPhoto = { uri: string; mimeType?: string; width?: number; height?: number };

export async function analyzePlantFromImage(
  params: {
    userId: string;
    localUri: string;
    mimeType?: string;
    width?: number;
    height?: number;
    plantId?: string;
    /** More photos of the same plant. */
    extraPhotos?: LocalPhoto[];
    userNotes?: string;
    cropType?: string;
    locale?: LocaleCode;
    /** Path of an earlier upload of this photo; the server reuses its scan. */
    storagePath?: string;
    /** Paths of the extra photos from that same earlier upload. */
    extraPaths?: string[];
  },
  options: {
    onStage?: (stage: ScanStage) => void;
    signal?: AbortSignal;
    /** Gets the new upload's path to pass back on retry, and null once it is removed. */
    onUploaded?: (storagePath: string | null, extraPaths?: string[]) => void | Promise<void>;
    /** Prevent an operation from crossing a UI or auth session change. */
    isCurrent?: () => boolean;
  } = {},
): Promise<AnalyzePlantInvokeResult> {
  const { onStage, signal, onUploaded, isCurrent } = options;
  const checkCancelled = () => {
    if (signal?.aborted || (isCurrent && !isCurrent())) throw new ScanCancelledError();
    requireScanConsent(params.userId);
  };

  onStage?.('preparing');
  if (APP_CONFIG.demoMode) {
    return demoAnalysis();
  }

  checkCancelled();
  await requireFreshScanConsent(params.userId);
  checkCancelled();
  const reused = Boolean(params.storagePath);
  let storagePath = params.storagePath;
  let extraPaths = storagePath ? (params.extraPaths ?? []) : [];
  if (!storagePath) {
    const photos: LocalPhoto[] = [
      { uri: params.localUri, mimeType: params.mimeType, width: params.width, height: params.height },
      ...(params.extraPhotos ?? []),
    ];
    // Every photo is checked before the first one is sent.
    const prepared: PreparedImage[] = [];
    for (const photo of photos) {
      prepared.push(await validateAndCompressImage(photo));
      checkCancelled();
    }

    onStage?.('uploading');
    const uploaded: string[] = [];
    try {
      for (const image of prepared) {
        uploaded.push(await uploadPlantImage(params.userId, image, checkCancelled));
      }
    } catch (error) {
      for (const path of uploaded) await removePlantImage(path);
      throw error;
    }
    [storagePath, ...extraPaths] = uploaded;
  }

  // Once the request is sent the server may have created the scan, even if the
  // user cancels; from then on the image belongs to that scan.
  let requestSent = false;
  try {
    checkCancelled();
    if (!reused) {
      if (extraPaths.length > 0) await onUploaded?.(storagePath, extraPaths);
      else await onUploaded?.(storagePath);
    }
    checkCancelled();
    onStage?.('analyzing');
    requestSent = true;
    return await invokeAnalyze(
      {
        storagePath,
        additionalPaths: extraPaths.length > 0 ? extraPaths : undefined,
        plantId: params.plantId,
        userNotes: params.userNotes?.trim() || undefined,
        cropType: params.cropType || undefined,
        locale: params.locale,
      },
      signal,
    );
  } catch (error) {
    // A reused path may already belong to a scan from an earlier try whose reply
    // was lost (a 429 then leaves that scan in place), so its photo is kept.
    const noScan =
      !reused &&
      ((error instanceof EdgeFunctionError && error.code !== null && NO_SCAN_CREATED.has(error.code)) ||
        (!requestSent &&
          (error instanceof ScanCancelledError ||
            (error instanceof EdgeFunctionError && error.code === 'CONSENT_REQUIRED'))));
    if (noScan) {
      for (const path of [storagePath, ...extraPaths]) await removePlantImage(path);
      await onUploaded?.(null);
    }
    throw error;
  }
}

/** Runs the analysis again for a scan that failed (same image, same scan row). */
export async function retryScan(scan: Scan, locale?: LocaleCode): Promise<AnalyzePlantInvokeResult> {
  await requireFreshScanConsent(scan.user_id);
  return invokeAnalyze({
    scanId: scan.id,
    storagePath: scan.storage_path,
    userNotes: scan.user_notes ?? undefined,
    cropType: scan.crop_type ?? undefined,
    locale,
  });
}

/** Translates a saved result. The server keeps the translation for next time. */
export async function translateScanResult(
  scanId: string,
  locale: LocaleCode,
): Promise<AnalyzePlantResponse> {
  const { data, error } = await supabase.functions.invoke('translate-scan', {
    body: { scanId, locale },
    timeout: APP_CONFIG.scanTimeoutMs,
  });
  if (error) throw await toEdgeFunctionError(error);
  const parsed = analyzePlantResponseSchema.safeParse((data as { analysis?: unknown } | null)?.analysis);
  if (!parsed.success) {
    throw new EdgeFunctionError('Unexpected translation format', null, 502);
  }
  return parsed.data;
}

/** Deletes the scan, its result, its feedback and its stored image. */
export async function deleteScan(scanId: string): Promise<void> {
  const { error } = await supabase.functions.invoke('delete-scan', {
    body: { scanId },
  });
  if (error) throw await toEdgeFunctionError(error);
}
