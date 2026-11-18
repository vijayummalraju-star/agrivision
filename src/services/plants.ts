import { supabase } from '@/src/services/supabase';
import type { Plant } from '@/src/types/database';
import type { PlantInput } from '@/src/schemas/plant';

export async function listPlants(userId: string): Promise<Plant[]> {
  const { data, error } = await supabase
    .from('plants')
    .select('*')
    .eq('user_id', userId)
    .order('updated_at', { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function getPlant(plantId: string): Promise<Plant | null> {
  const { data, error } = await supabase.from('plants').select('*').eq('id', plantId).maybeSingle();
  if (error) throw error;
  return data;
}

export async function createPlant(userId: string, input: PlantInput): Promise<Plant> {
  const { data, error } = await supabase
    .from('plants')
    .insert({
      user_id: userId,
      name: input.name,
      species: input.species || null,
      notes: input.notes || null,
    })
    .select('*')
    .single();
  if (error) throw error;
  return data;
}

export async function updatePlant(plantId: string, input: PlantInput): Promise<Plant> {
  const { data, error } = await supabase
    .from('plants')
    .update({
      name: input.name,
      species: input.species || null,
      notes: input.notes || null,
    })
    .eq('id', plantId)
    .select('*')
    .single();
  if (error) throw error;
  return data;
}

export async function deletePlant(plantId: string): Promise<void> {
  const { error } = await supabase.from('plants').delete().eq('id', plantId);
  if (error) throw error;
}