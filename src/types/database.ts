import type { AssessmentStatus } from '@/src/types/ai';

export type ScanStatus = 'pending' | 'processing' | 'completed' | 'failed' | 'deleted';

export type Profile = {
  id: string;
  display_name: string | null;
  avatar_url: string | null;
  locale: string | null;
  ai_consent_at: string | null;
  created_at: string;
  updated_at: string;
};

export type Plant = {
  id: string;
  user_id: string;
  name: string;
  species: string | null;
  crop_type: string | null;
  planting_date: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

export type Scan = {
  id: string;
  user_id: string;
  plant_id: string | null;
  storage_path: string;
  /** Other photos of the same plant. */
  extra_paths: string[];
  mime_type: string | null;
  status: ScanStatus;
  error_message: string | null;
  crop_type: string | null;
  user_notes: string | null;
  plant_name: string | null;
  assessment_status: AssessmentStatus | null;
  summary: string | null;
  created_at: string;
  updated_at: string;
};

export type ScanSummary = Pick<
  Scan,
  'id' | 'plant_name' | 'crop_type' | 'created_at' | 'status' | 'assessment_status' | 'summary'
>;

export type ScanResultRow = {
  id: string;
  scan_id: string;
  schema_version: string;
  payload: Record<string, unknown>;
  /** Saved translations by language code, written by the translate-scan function. */
  translations: Record<string, unknown>;
  model_provider: string | null;
  model_name: string | null;
  created_at: string;
};

export type DiseaseSource = { authority: string; note?: string };

export type DiseaseCategory =
  | 'fungal'
  | 'oomycete'
  | 'bacterial'
  | 'viral'
  | 'pest'
  | 'nutrient'
  | 'environmental';

export type Disease = {
  id: string;
  common_name: string;
  scientific_name: string | null;
  category: DiseaseCategory | null;
  crops_affected: string[];
  symptoms: string;
  management_cultural: string | null;
  management_chemical: string | null;
  prevention: string | null;
  sources: unknown;
  /** Telugu and Hindi text, read through localizeDisease(). */
  translations: unknown;
  verified: boolean;
  created_at: string;
  updated_at: string;
};

export type Conversation = {
  id: string;
  user_id: string;
  title: string | null;
  created_at: string;
  updated_at: string;
};

export type ChatMessage = {
  id: string;
  conversation_id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  metadata: Record<string, unknown> | null;
  created_at: string;
};

export type ReminderRecurrence = 'none' | 'daily' | 'weekly';

export type Reminder = {
  id: string;
  user_id: string;
  plant_id: string | null;
  title: string;
  body: string | null;
  due_at: string;
  completed: boolean;
  recurrence: ReminderRecurrence;
  notification_id: string | null;
  created_at: string;
  updated_at: string;
};

export type Feedback = {
  id: string;
  user_id: string;
  scan_id: string | null;
  rating: number | null;
  comment: string | null;
  created_at: string;
};
