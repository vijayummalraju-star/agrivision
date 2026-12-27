import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Screen } from './Screen';
import { Text } from './Text';
import { spacing } from '@/src/theme';

type Props = {
  /** Translation prefix, for example "legal.privacy". */
  prefix: string;
  /** Number of sections: keys `<prefix>.s1Title` / `<prefix>.s1Body` … */
  sections: number;
};

/** Long-form text screen (privacy policy, terms, about) built from translations. */
export function LegalDocument({ prefix, sections }: Props) {
  const { t } = useTranslation();
  return (
    <Screen scroll>
      <Text secondary variant="bodySmall">
        {t(`${prefix}.intro`)}
      </Text>
      {Array.from({ length: sections }, (_, index) => index + 1).map((n) => (
        <View key={n} style={styles.section}>
          <Text variant="subtitle" accessibilityRole="header">
            {t(`${prefix}.s${n}Title`)}
          </Text>
          <Text>{t(`${prefix}.s${n}Body`)}</Text>
        </View>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.xs },
});
