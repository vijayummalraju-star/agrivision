import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Button } from '@/src/components/ui/Button';
import { IconButton } from '@/src/components/ui/IconButton';
import { Notice } from '@/src/components/ui/Notice';
import { Text } from '@/src/components/ui/Text';
import { TextInput } from '@/src/components/ui/TextInput';
import { useSubmitFeedback } from '@/src/hooks/useFeedback';
import { useTheme } from '@/src/hooks/useTheme';
import { iconSize, spacing } from '@/src/theme';
import { errorMessageKey } from '@/src/utils/errors';

const STARS = [1, 2, 3, 4, 5];
const MAX_COMMENT = 2000;

type Props = {
  /** When set, the feedback is about this scan; otherwise about the app. */
  scanId?: string;
  title: string;
  onSent?: () => void;
};

/** Star rating with an optional comment. */
export function ScanFeedback({ scanId, title, onSent }: Props) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const submit = useSubmitFeedback(scanId);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [needsRating, setNeedsRating] = useState(false);
  const sending = useRef(false);

  if (submit.isSuccess) {
    return <Notice tone="success" message={t('feedback.thanks')} />;
  }

  const send = () => {
    if (sending.current || submit.isPending) return;
    if (rating === 0) {
      setNeedsRating(true);
      return;
    }
    sending.current = true;
    submit.mutate(
      { rating, comment },
      {
        onSuccess: () => {
          sending.current = false;
          onSent?.();
        },
        onError: () => {
          sending.current = false;
        },
      },
    );
  };

  return (
    <View style={styles.wrap}>
      <Text variant="subtitle">{title}</Text>
      <View style={styles.stars} accessibilityRole="radiogroup" accessibilityLabel={t('feedback.ratingLabel')}>
        {STARS.map((value) => (
          <IconButton
            key={value}
            name={value <= rating ? 'star' : 'star-outline'}
            size={iconSize.xl}
            color={value <= rating ? colors.warning : colors.textSecondary}
            label={t('feedback.starLabel', { stars: value })}
            accessibilityState={{ selected: value === rating }}
            onPress={() => {
              setRating(value);
              setNeedsRating(false);
            }}
          />
        ))}
      </View>
      {needsRating ? (
        <Text variant="caption" accessibilityRole="alert" style={{ color: colors.error }}>
          {t('feedback.ratingRequired')}
        </Text>
      ) : null}
      <TextInput
        label={t('feedback.commentLabel')}
        placeholder={t('feedback.commentPlaceholder')}
        value={comment}
        onChangeText={setComment}
        multiline
        maxLength={MAX_COMMENT}
      />
      {submit.isError ? (
        <Notice tone="error" message={t(errorMessageKey(submit.error, 'errors.feedbackFailed'))} />
      ) : null}
      <Button
        title={t('feedback.send')}
        variant="secondary"
        onPress={send}
        loading={submit.isPending}
        fullWidth
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.sm },
  stars: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
});
