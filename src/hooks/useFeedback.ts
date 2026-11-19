import { useMutation } from '@tanstack/react-query';
import { submitFeedback } from '@/src/services/feedback';
import type { FeedbackInput } from '@/src/schemas/scan';
import { useAuthStore } from '@/src/store/authStore';

/** Sends app feedback, or feedback about one scan when `scanId` is given. */
export function useSubmitFeedback(scanId?: string) {
  const userId = useAuthStore((s) => s.user?.id);
  return useMutation({
    mutationFn: (input: FeedbackInput) => {
      if (!userId) throw new Error('errors.sessionExpired');
      return submitFeedback(userId, input, scanId);
    },
  });
}
