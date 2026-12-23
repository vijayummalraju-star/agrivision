import { useRef, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { DisclaimerBanner } from '@/src/components/ui/DisclaimerBanner';
import { ErrorState } from '@/src/components/ui/ErrorState';
import { IconButton } from '@/src/components/ui/IconButton';
import { LinkText } from '@/src/components/ui/LinkText';
import { MarkdownText } from '@/src/components/ui/MarkdownText';
import { Notice } from '@/src/components/ui/Notice';
import { OfflineBanner } from '@/src/components/ui/OfflineBanner';
import { Screen } from '@/src/components/ui/Screen';
import { Text } from '@/src/components/ui/Text';
import { TextInput } from '@/src/components/ui/TextInput';
import { replySpeechLines, speechLocaleFromScript } from '@/src/components/scan/resultSpeech';
import { useMessages, useSendMessage } from '@/src/hooks/useAssistant';
import { useLocale } from '@/src/hooks/useLocale';
import { useNetwork } from '@/src/hooks/useNetwork';
import { useReadAloud } from '@/src/hooks/useReadAloud';
import { useResponsiveWidth } from '@/src/hooks/useResponsiveWidth';
import { useTheme } from '@/src/hooks/useTheme';
import { radius, spacing } from '@/src/theme';
import type { ChatMessage } from '@/src/types/database';
import { errorMessageKey } from '@/src/utils/errors';

/** Same limit as the agricultural-assistant function. */
const MAX_MESSAGE = 4000;

const firstParam = (value: string | string[] | undefined) =>
  Array.isArray(value) ? value[0] : value;

type Row = Pick<ChatMessage, 'id' | 'role' | 'content'>;

/** One conversation. The route id is "new" until the first message is sent. */
export default function ChatScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const locale = useLocale();
  const { windowHeight } = useResponsiveWidth();
  const { isConnected } = useNetwork();
  const params = useLocalSearchParams<{
    id: string;
    plantName?: string;
    crop?: string;
    issue?: string;
  }>();
  const routeId = Array.isArray(params.id) ? params.id[0] : params.id;
  const [conversationId, setConversationId] = useState<string | undefined>(
    routeId && routeId !== 'new' ? routeId : undefined,
  );
  // Set when the chat was opened from a scan result. The question can be edited
  // and nothing is sent until the user presses send.
  const plantName = firstParam(params.plantName)?.slice(0, 200);
  const crop = firstParam(params.crop)?.slice(0, 100);
  const issue = firstParam(params.issue)?.slice(0, 200);
  const [input, setInput] = useState(() =>
    issue
      ? t('assistant.askAboutIssue', { issue })
      : plantName
        ? t('assistant.askAboutPlant', { plant: plantName })
        : '',
  );
  const readAloud = useReadAloud();
  const [pending, setPending] = useState<string | null>(null);
  const [errorKey, setErrorKey] = useState<string | null>(null);
  const listRef = useRef<FlatList<Row>>(null);
  const sending = useRef(false);
  const pinned = useRef(true);

  const messages = useMessages(conversationId);
  const sendMessage = useSendMessage();
  const composerMaxHeight = Math.max(spacing.xxxl, Math.min(spacing.xxxl * 3, Math.round(windowHeight * 0.3)));

  const send = () => {
    const text = input.trim();
    if (!text || sending.current || sendMessage.isPending || !isConnected) return;
    sending.current = true;
    pinned.current = true;
    setInput('');
    setPending(text);
    setErrorKey(null);
    sendMessage.mutate(
      {
        message: text,
        conversationId,
        ...(plantName || crop ? { plantContext: { plantName, crop } } : {}),
      },
      {
        onSuccess: (result) => {
          setConversationId(result.conversationId);
          setPending(null);
        },
        onError: (error) => {
          // Put the text back so that it can be edited or sent again.
          setInput(text);
          setPending(null);
          setErrorKey(errorMessageKey(error, 'errors.assistantFailed'));
        },
        onSettled: () => {
          sending.current = false;
        },
      },
    );
  };

  const rows: Row[] = [
    ...(messages.data ?? []),
    ...(pending ? [{ id: 'pending', role: 'user' as const, content: pending }] : []),
  ];

  const header = (
    <View style={styles.header}>
      <DisclaimerBanner text={t('assistant.disclaimer')} />
      {messages.isLoading ? (
        <ActivityIndicator color={colors.primary} accessibilityLabel={t('common.loading')} />
      ) : null}
      {messages.isError ? (
        <ErrorState
          message={t(errorMessageKey(messages.error, 'errors.loadFailed'))}
          onRetry={() => void messages.refetch()}
          retrying={messages.isFetching}
        />
      ) : null}
      {!conversationId && !pending ? (
        <>
          <Text secondary>{t('assistant.intro')}</Text>
          <Text secondary variant="bodySmall">
            {t('assistant.voiceTip')}
          </Text>
        </>
      ) : null}
    </View>
  );

  const footer = (
    <View style={styles.footer}>
      {sendMessage.isPending ? (
        <View style={styles.typing} accessibilityLiveRegion="polite">
          <ActivityIndicator size="small" color={colors.primary} />
          <Text secondary variant="bodySmall">
            {t('assistant.thinking')}
          </Text>
        </View>
      ) : null}
      {errorKey ? <Notice tone="error" message={t(errorKey)} /> : null}
    </View>
  );

  return (
    <Screen
      padded={false}
      safeBottom={false}
      footer={
        <View
          style={[
            styles.composer,
            { borderTopColor: colors.border, backgroundColor: colors.background },
          ]}
        >
          <OfflineBanner />
          <View style={styles.inputRow}>
            <View style={styles.input}>
              <TextInput
                accessibilityLabel={t('assistant.inputLabel')}
                value={input}
                onChangeText={setInput}
                placeholder={t('assistant.placeholder')}
                multiline
                maxLength={MAX_MESSAGE}
                style={[styles.inputBox, { maxHeight: composerMaxHeight }]}
              />
            </View>
            <IconButton
              name="send"
              label={t('assistant.send')}
              onPress={send}
              disabled={!input.trim() || sendMessage.isPending || !isConnected}
            />
          </View>
        </View>
      }
    >
      <FlatList
        ref={listRef}
        style={styles.fill}
        contentContainerStyle={styles.list}
        data={rows}
        keyExtractor={(item) => item.id}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        scrollEventThrottle={16}
        ListHeaderComponent={header}
        ListFooterComponent={footer}
        onScroll={(event) => {
          const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;
          const distance = contentSize.height - layoutMeasurement.height - contentOffset.y;
          pinned.current = distance < spacing.xxxl;
        }}
        onContentSizeChange={() => {
          if (pinned.current) listRef.current?.scrollToEnd({ animated: false });
        }}
        renderItem={({ item, index }) => {
          const mine = item.role === 'user';
          const announce = !mine && index === rows.length - 1;
          return (
            <View
              style={[
                styles.bubble,
                mine ? styles.mine : styles.theirs,
                {
                  backgroundColor: mine ? colors.primaryLight : colors.surface,
                  borderColor: mine ? colors.primary : colors.border,
                },
              ]}
            >
              <Text variant="caption" secondary>
                {t(mine ? 'assistant.you' : 'assistant.assistant')}
              </Text>
              {mine ? (
                <Text selectable>{item.content}</Text>
              ) : (
                <MarkdownText announce={announce}>{item.content}</MarkdownText>
              )}
              {mine ? null : (
                <LinkText
                  label={t(readAloud.playingId === item.id ? 'result.stopReading' : 'assistant.listen')}
                  onPress={() =>
                    void readAloud.toggle(item.id, () => ({
                      locale: speechLocaleFromScript(item.content, locale),
                      lines: replySpeechLines(item.content),
                    }))
                  }
                />
              )}
              {readAloud.error?.id === item.id ? (
                <Notice tone="error" message={t(`assistant.${readAloud.error.reason}`)} />
              ) : null}
            </View>
          );
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  list: { padding: spacing.lg, gap: spacing.md, flexGrow: 1 },
  header: { gap: spacing.md },
  footer: { gap: spacing.md },
  typing: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  bubble: {
    maxWidth: '88%',
    flexShrink: 1,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    gap: spacing.xs,
  },
  mine: { alignSelf: 'flex-end' },
  theirs: { alignSelf: 'flex-start' },
  composer: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    gap: spacing.sm,
  },
  inputRow: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm },
  input: { flex: 1, minWidth: 0 },
  inputBox: { minHeight: 48 },
});
