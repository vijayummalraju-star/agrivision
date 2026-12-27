import { useEffect, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { Text } from '@/src/components/ui/Text';
import { APP_CONFIG } from '@/src/constants/config';
import { useTheme } from '@/src/hooks/useTheme';
import { getSignedImageUrl } from '@/src/services/storage';
import { isOwnedAvatarPath } from '@/src/utils/avatarPath';

type Props = {
  name?: string | null;
  /** Storage path in the private avatars bucket, not a public URL. */
  storagePath?: string | null;
  userId?: string | null;
  size?: number;
};

/** Circle with the profile photo, or the first letter of the name. */
export function Avatar({ name, storagePath, userId, size = 48 }: Props) {
  const { colors } = useTheme();
  const [loaded, setLoaded] = useState<{ path: string; uri: string | null } | null>(null);
  const initial = (name?.trim()?.[0] ?? '?').toUpperCase();
  const ownedPath = storagePath && userId && isOwnedAvatarPath(storagePath, userId) ? storagePath : null;
  const uri = loaded?.path === ownedPath ? loaded.uri : null;

  useEffect(() => {
    if (!ownedPath) return;
    let active = true;
    void getSignedImageUrl(ownedPath, APP_CONFIG.signedUrlSeconds, APP_CONFIG.avatarBucket).then((url) => {
      if (active) setLoaded({ path: ownedPath, uri: url });
    });
    return () => {
      active = false;
    };
  }, [ownedPath]);

  if (uri) {
    return (
      <Image
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        source={{ uri }}
        style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: colors.primaryLight }}
      />
    );
  }

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        styles.fallback,
        { width: size, height: size, borderRadius: size / 2, backgroundColor: colors.primaryLight },
      ]}
    >
      <Text
        variant="subtitle"
        accessibilityRole="text"
        maxFontSizeMultiplier={1}
        style={{ color: colors.onPrimaryLight }}
      >
        {initial}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  fallback: { alignItems: 'center', justifyContent: 'center' },
});
