import { StyleSheet, View } from 'react-native';
import { Text } from '@/src/components/ui/Text';
import { spacing } from '@/src/theme';
import { parseMarkdown, type InlinePart } from '@/src/utils/markdown';

type Props = { children: string; announce?: boolean };

function Inline({ parts }: { parts: InlinePart[] }) {
  return parts.map((part, index) => (
    <Text key={index} style={part.bold ? styles.bold : undefined}>
      {part.text}
    </Text>
  ));
}

/** Shows an AI reply with its bold text and lists instead of raw `**` marks. */
export function MarkdownText({ children, announce }: Props) {
  return (
    <View style={styles.wrap} accessibilityLiveRegion={announce ? 'polite' : undefined}>
      {parseMarkdown(children).map((block, index) =>
        block.kind === 'bullet' ? (
          <View key={index} style={styles.bullet}>
            <Text>{block.marker}</Text>
            <Text selectable style={styles.bulletText}>
              <Inline parts={block.parts} />
            </Text>
          </View>
        ) : (
          <Text key={index} selectable style={block.kind === 'heading' ? styles.bold : undefined}>
            <Inline parts={block.parts} />
          </Text>
        ),
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.sm },
  bold: { fontWeight: '700' },
  bullet: { flexDirection: 'row', gap: spacing.sm },
  bulletText: { flex: 1, minWidth: 0 },
});
