import { Tabs } from 'expo-router/js-tabs';
import { type ColorValue, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, type IconName } from '../../src/components';
import { radius, useTheme } from '../../src/theme';

function tabIcon(name: IconName, focusedName: IconName) {
  function TabIcon({ color, focused }: { color: ColorValue; focused: boolean }) {
    const { colors } = useTheme();
    return (
      <View style={[styles.icon, focused && { backgroundColor: colors.accentMuted }]}>
        <Icon name={focused ? focusedName : name} size={24} color={color} />
      </View>
    );
  }
  return TabIcon;
}

export default function TabsLayout() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          height: 72 + insets.bottom,
          paddingTop: 8,
        },
        tabBarLabelStyle: { fontSize: 12, fontWeight: '700' },
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: 'Cifras', tabBarIcon: tabIcon('musical-notes-outline', 'musical-notes') }}
      />
      <Tabs.Screen
        name="repertoires"
        options={{ title: 'Repertórios', tabBarIcon: tabIcon('list-outline', 'list') }}
      />
      <Tabs.Screen
        name="tuner"
        options={{ title: 'Afinador', tabBarIcon: tabIcon('pulse-outline', 'pulse') }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  icon: { width: 58, height: 32, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
});
