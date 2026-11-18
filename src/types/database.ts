export type ScanStatus = 'pending' | 'processing' | 'completed' | 'failed' | 'deleted';

export type Profile = {
  id: string;
  display_name: string | null;
  avatar_url: string | null;
  locale: string | null;
  created_at: string;
  updated_at: string;
};

export type Plant = {
  id: string;
  user_id: string;
  name: string;
  species: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

export type Scan = {
  id: string;
  user_id: string;
  plant_id: string | null;
  storage_path: string;
  mime_type: string | null;
  status: ScanStatus;
  error_message: string | null;
  created_at: string;
  updated_at: string;
};

export type ScanResultRow = {
  id: string;
  scan_id: string;
  schema_version: string;
  payload: Record<string, unknown>;
  model_provider: string | null;
  model_name: string | null;
  created_at: string;
};

export type Disease = {
  id: string;
  common_name: string;
  scientific_name: string | null;
  crops_affected: string[];
  symptoms: string;
  management_cultural: string | null;
  management_chemical: string | null;
  prevention: string | null;
  sources: unknown;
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