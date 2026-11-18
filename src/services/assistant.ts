import { supabase } from '@/src/services/supabase';
import { toEdgeFunctionError } from '@/src/services/functionErrors';
import type { ChatMessage, Conversation } from '@/src/types/database';

export async function listConversations(userId: string): Promise<Conversation[]> {
  const { data, error } = await supabase
    .from('conversations')
    .select('*')
    .eq('user_id', userId)
    .order('updated_at', { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function getMessages(conversationId: string): Promise<ChatMessage[]> {
  const { data, error } = await supabase
    .from('chat_messages')
    .select('*')
    .eq('conversation_id', conversationId)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export async function sendAssistantMessage(params: {
  message: string;
  conversationId?: string;
  plantContext?: { plantName?: string; crop?: string };
}): Promise<{ conversationId: string; reply: string }> {
  const { data, error } = await supabase.functions.invoke('agricultural-assistant', {
    body: params,
  });
  if (error) throw await toEdgeFunctionError(error);

  const payload = data as { conversationId: string; reply: string };
  return payload;
}