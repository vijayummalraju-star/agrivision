import { Tabs } from 'expo-router';
import { PixelRatio, Platform, StyleSheet, View, type ColorValue } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TabBarLabel } from '@/src/components/navigation/TabBarLabel';
import { tabBarFrame } from '@/src/components/navigation/tabBarMetrics';
import { layout } from '@/src/constants/layout';
import { useTheme } from '@/src/hooks/useTheme';

function TabIcon({
  focused,
  color,
  size,
  active,
  inactive,
}: {
  focused: boolean;
  color: ColorValue;
  size: number;
  active: keyof typeof Ionicons.glyphMap;
  inactive: keyof typeof Ionicons.glyphMap;
}) {
  return <Ionicons name={focused ? active : inactive} color={String(color)} size={size} />;
}

export default function TabLayout() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const frame = tabBarFrame(insets.bottom, PixelRatio.getFontScale());

  const label = ({ focused, color, children }: { focused: boolean; color: ColorValue; children: string }) => (
    <TabBarLabel focused={focused} color={color}>
      {children}
    </TabBarLabel>
  );

  return (
    <Tabs
      backBehavior="history"
      screenOptions={{
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarHideOnKeyboard: Platform.OS === 'android',
        tabBarLabelPosition: 'below-icon',
        tabBarLabel: label,
        tabBarItemStyle: { minWidth: 0 },
        tabBarStyle: {
          backgroundColor: colors.tabBar,
          borderTopColor: colors.tabBarBorder,
          height: frame.height,
          paddingBottom: frame.paddingBottom,
          paddingTop: frame.paddingTop,
        },
        headerStyle: { backgroundColor: colors.background },
        headerShadowVisible: false,
        headerTintColor: colors.primary,
        headerTitleStyle: { color: colors.text },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t('tabs.home'),
          headerShown: false,
          tabBarIcon: ({ color, size, focused }) => (
            <TabIcon focused={focused} color={color} size={size} active="home" inactive="home-outline" />
          ),
        }}
      />
      <Tabs.Screen
        name="plants"
        options={{
          title: t('tabs.plants'),
          tabBarIcon: ({ color, size, focused }) => (
            <TabIcon focused={focused} color={color} size={size} active="leaf" inactive="leaf-outline" />
          ),
        }}
      />
      <Tabs.Screen
        name="scan"
        options={{
          title: t('tabs.scan'),
          headerShown: false,
          tabBarAccessibilityLabel: t('tabs.scan'),
          tabBarIcon: ({ focused }) => (
            <View
              style={[
                styles.scan,
                { backgroundColor: focused ? colors.primaryDark : colors.primary },
              ]}
            >
              <Ionicons name="camera" color={colors.onPrimary} size={22} />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="history"
        options={{
          title: t('tabs.history'),
          tabBarIcon: ({ color, size, focused }) => (
            <TabIcon focused={focused} color={color} size={size} active="time" inactive="time-outline" />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: t('tabs.profile'),
          headerShown: false,
          tabBarIcon: ({ color, size, focused }) => (
            <TabIcon focused={focused} color={color} size={size} active="person" inactive="person-outline" />
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  scan: {
    width: layout.scanButtonSize,
    height: layout.scanButtonSize,
    borderRadius: layout.scanButtonSize / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
