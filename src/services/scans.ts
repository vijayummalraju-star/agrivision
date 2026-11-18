import { supabase } from '@/src/services/supabase';
import { APP_CONFIG } from '@/src/constants/config';
import { EDUCATIONAL_DISCLAIMER } from '@/src/constants/disclaimer';
import { analyzePlantResponseSchema } from '@/src/schemas/aiResult';
import type { AnalyzeRequestInput } from '@/src/schemas/scan';
import type { AnalyzePlantInvokeResult } from '@/src/types/ai';
import type { Scan, ScanResultRow } from '@/src/types/database';
import { uploadPlantImage } from '@/src/services/storage';
import { toEdgeFunctionError } from '@/src/services/functionErrors';

function demoAnalysis(): AnalyzePlantInvokeResult {
  return {
    scanId: `demo-${Date.now()}`,
    isDemo: true,
    analysis: {
      schemaVersion: '1.0',
      plantName: 'Tomato (sample)',
      assessmentStatus: 'possible_issue',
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
        'This demo shows how AgriVision presents possible issues. Always inspect multiple leaves and compare with regional extension guides.',
      careSuggestions: [
        'Avoid overhead watering in the evening',
        'Remove heavily affected lower leaves',
        'Improve spacing for air circulation',
      ],
      disclaimer: EDUCATIONAL_DISCLAIMER,
      sourcesSuggested: ['Local agricultural extension office', 'Integrated pest management guides'],
    },
    model: { provider: 'demo', name: 'demo-mode' },
  };
}

export async function listScans(userId: string, limit = 50): Promise<Scan[]> {
  const { data, error } = await supabase
    .from('scans')
    .select('*')
    .eq('user_id', userId)
    .neq('status', 'deleted')
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) throw error;
  return data ?? [];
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

export async function analyzePlantFromImage(params: {
  userId: string;
  localUri: string;
  mimeType?: string;
  plantId?: string;
  userNotes?: string;
}): Promise<AnalyzePlantInvokeResult> {
  if (APP_CONFIG.demoMode) {
    return demoAnalysis();
  }

  const { storagePath, mimeType } = await uploadPlantImage(
    params.userId,
    params.localUri,
    params.mimeType,
  );

  const body: AnalyzeRequestInput = {
    storagePath,
    plantId: params.plantId,
    mimeType,
    userNotes: params.userNotes,
  };

  const { data, error } = await supabase.functions.invoke('analyze-plant', { body });
  if (error) throw await toEdgeFunctionError(error);

  const payload = data as {
    scanId: string;
    analysis: unknown;
    model?: { provider: string; name: string };
  };

  const parsed = analyzePlantResponseSchema.safeParse(payload.analysis);
  if (!parsed.success) {
    throw new Error('Unexpected analysis format from server');
  }

  return {
    scanId: payload.scanId,
    analysis: parsed.data,
    model: payload.model,
    isDemo: false,
  };
}

export async function deleteScan(scanId: string): Promise<void> {
  const { error } = await supabase.functions.invoke('delete-scan', {
    body: { scanId },
  });
  if (error) throw await toEdgeFunctionError(error);
}