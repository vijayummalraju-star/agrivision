import { useState } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native';
import { Screen } from '@/src/components/ui/Screen';
import { Text } from '@/src/components/ui/Text';
import { TextInput } from '@/src/components/ui/TextInput';
import { Button } from '@/src/components/ui/Button';
import { DisclaimerBanner } from '@/src/components/ui/DisclaimerBanner';
import { sendAssistantMessage } from '@/src/services/assistant';
import { spacing } from '@/src/theme';

type Msg = { id: string; role: 'user' | 'assistant'; content: string };

export default function AssistantScreen() {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState('');
  const [conversationId, setConversationId] = useState<string | undefined>();
  const [loading, setLoading] = useState(false);

  const send = async () => {
    const text = input.trim();
    if (!text) return;
    setInput('');
    const userMsg: Msg = { id: `u-${Date.now()}`, role: 'user', content: text };
    setMessages((m) => [...m, userMsg]);
    setLoading(true);
    try {
      const res = await sendAssistantMessage({ message: text, conversationId });
      setConversationId(res.conversationId);
      setMessages((m) => [...m, { id: `a-${Date.now()}`, role: 'assistant', content: res.reply }]);
    } catch (e) {
      setMessages((m) => [
        ...m,
        {
          id: `e-${Date.now()}`,
          role: 'assistant',
          content: e instanceof Error ? e.message : 'Could not reach assistant',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen padded={false}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <FlatList
          contentContainerStyle={styles.list}
          data={messages}
          keyExtractor={(item) => item.id}
          ListHeaderComponent={<DisclaimerBanner />}
          renderItem={({ item }) => (
            <View style={[styles.bubble, item.role === 'user' ? styles.user : styles.assistant]}>
              <Text variant="bodySmall">{item.content}</Text>
            </View>
          )}
        />
        <View style={styles.composer}>
          <TextInput value={input} onChangeText={setInput} placeholder="Ask about crop care…" multiline />
          <Button title="Send" onPress={() => void send()} loading={loading} fullWidth />
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  list: { padding: spacing.lg, gap: spacing.sm, flexGrow: 1 },
  bubble: { padding: spacing.md, borderRadius: 12, maxWidth: '90%' },
  user: { alignSelf: 'flex-end', backgroundColor: '#E8F5E9' },
  assistant: { alignSelf: 'flex-start', backgroundColor: '#fff', borderWidth: 1, borderColor: '#D1D5DB' },
  composer: { padding: spacing.lg, gap: spacing.sm, borderTopWidth: 1, borderTopColor: '#D1D5DB' },
});