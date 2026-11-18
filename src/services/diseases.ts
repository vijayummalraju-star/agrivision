import { supabase } from '@/src/services/supabase';
import type { Disease } from '@/src/types/database';

export async function listDiseases(search?: string): Promise<Disease[]> {
  let query = supabase.from('diseases').select('*').order('common_name', { ascending: true }).limit(100);

  if (search && search.trim().length > 0) {
    query = query.ilike('common_name', `%${search.trim()}%`);
  }

  const { data, error } = await query;
  if (error) throw error;
  return data ?? [];
}

export async function getDisease(id: string): Promise<Disease | null> {
  const { data, error } = await supabase.from('diseases').select('*').eq('id', id).maybeSingle();
  if (error) throw error;
  return data;
}