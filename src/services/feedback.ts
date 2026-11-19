import { supabase } from '@/src/services/supabase';
import type { FeedbackInput } from '@/src/schemas/scan';

/** `scanId` is set when the feedback is about one scan result. */
export async function submitFeedback(
  userId: string,
  input: FeedbackInput,
  scanId?: string,
): Promise<void> {
  const { error } = await supabase.from('feedback').insert({
    user_id: userId,
    scan_id: scanId ?? null,
    rating: input.rating,
    comment: input.comment?.trim() || null,
  });
  if (error) throw error;
}
