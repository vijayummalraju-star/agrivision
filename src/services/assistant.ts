import { supabase } from '@/src/services/supabase';
import { toEdgeFunctionError } from '@/src/services/functionErrors';
import type { ChatMessage, Conversation } from '@/src/types/database';
import type { LocaleCode } from '@/src/store/settingsStore';

export async function listConversations(userId: string): Promise<Conversation[]> {
  const { data, error } = await supabase
    .from('conversations')
    .select('*')
    .eq('user_id', userId)
    .order('updated_at', { ascending: false })
    .limit(50);
  if (error) throw error;
  return data ?? [];
}

export async function getMessages(conversationId: string): Promise<ChatMessage[]> {
  const { data, error } = await supabase
    .from('chat_messages')
    .select('*')
    .eq('conversation_id', conversationId)
    .in('role', ['user', 'assistant'])
    .order('created_at', { ascending: false })
    .limit(200);
  if (error) throw error;
  // Newest 200 first, then back in reading order.
  return (data ?? []).reverse();
}

export async function sendAssistantMessage(params: {
  message: string;
  conversationId?: string;
  locale?: LocaleCode;
  plantContext?: { plantName?: string; crop?: string };
}): Promise<{ conversationId: string; reply: string }> {
  const { data, error } = await supabase.functions.invoke('agricultural-assistant', {
    body: params,
    timeout: 60_000,
  });
  if (error) throw await toEdgeFunctionError(error);

  const payload = data as { conversationId?: unknown; reply?: unknown } | null;
  if (typeof payload?.conversationId !== 'string' || typeof payload.reply !== 'string') {
    throw new Error('errors.aiInvalid');
  }
  return { conversationId: payload.conversationId, reply: payload.reply };
}

/** Deleting a conversation also deletes its messages (database cascade). */
export async function deleteConversation(conversationId: string): Promise<void> {
  const { error } = await supabase.from('conversations').delete().eq('id', conversationId);
  if (error) throw error;
}

export async function deleteAllConversations(userId: string): Promise<void> {
  const { error } = await supabase.from('conversations').delete().eq('user_id', userId);
  if (error) throw error;
}
