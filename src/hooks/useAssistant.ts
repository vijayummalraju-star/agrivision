import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocale } from '@/src/hooks/useLocale';
import {
  deleteAllConversations,
  deleteConversation,
  getMessages,
  listConversations,
  sendAssistantMessage,
} from '@/src/services/assistant';
import { useAuthStore } from '@/src/store/authStore';
import type { ChatMessage } from '@/src/types/database';

export const assistantKeys = {
  all: ['assistant'] as const,
  conversations: (userId: string | undefined) => ['assistant', 'conversations', userId] as const,
  messages: (conversationId: string | undefined) =>
    ['assistant', 'messages', conversationId] as const,
};

export function useConversations() {
  const userId = useAuthStore((s) => s.user?.id);
  return useQuery({
    queryKey: assistantKeys.conversations(userId),
    queryFn: () => listConversations(userId!),
    enabled: Boolean(userId),
  });
}

export function useMessages(conversationId?: string) {
  return useQuery({
    queryKey: assistantKeys.messages(conversationId),
    queryFn: () => getMessages(conversationId!),
    enabled: Boolean(conversationId),
  });
}

/** Sends one message in the user's language and refreshes the conversation. */
export function useSendMessage() {
  const queryClient = useQueryClient();
  const userId = useAuthStore((s) => s.user?.id);
  const locale = useLocale();
  return useMutation({
    mutationFn: (params: {
      message: string;
      conversationId?: string;
      plantContext?: { plantName?: string; crop?: string };
    }) =>
      sendAssistantMessage({ ...params, locale }),
    onSuccess: (result, variables) => {
      // Show the exchange straight away, then reload the saved messages.
      const key = assistantKeys.messages(result.conversationId);
      const now = Date.now();
      const base = { conversation_id: result.conversationId, metadata: null };
      queryClient.setQueryData<ChatMessage[]>(key, (old) => [
        ...(old ?? []),
        {
          ...base,
          id: `local-user-${now}`,
          role: 'user',
          content: variables.message,
          created_at: new Date(now).toISOString(),
        },
        {
          ...base,
          id: `local-assistant-${now}`,
          role: 'assistant',
          content: result.reply,
          created_at: new Date(now + 1).toISOString(),
        },
      ]);
      void queryClient.invalidateQueries({ queryKey: key });
      void queryClient.invalidateQueries({ queryKey: assistantKeys.conversations(userId) });
    },
  });
}

export function useDeleteConversation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (conversationId: string) => deleteConversation(conversationId),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: assistantKeys.all }),
  });
}

export function useDeleteAllConversations() {
  const queryClient = useQueryClient();
  const userId = useAuthStore((s) => s.user?.id);
  return useMutation({
    mutationFn: () => {
      if (!userId) throw new Error('errors.sessionExpired');
      return deleteAllConversations(userId);
    },
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: assistantKeys.all }),
  });
}
