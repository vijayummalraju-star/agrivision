import { Link, Stack } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { Text } from '@/src/components/ui/Text';
import { Screen } from '@/src/components/ui/Screen';
import { spacing } from '@/src/theme';

export default function NotFoundScreen() {
  return (
    <>
      <Stack.Screen options={{ title: 'Not found' }} />
      <Screen>
        <View style={styles.wrap}>
          <Text variant="title">Page not found</Text>
          <Link href="/">
            <Text style={styles.link}>Go home</Text>
          </Link>
        </View>
      </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.md },
  link: { color: '#2E7D32', fontWeight: '600' },
});