import { Tabs } from 'expo-router/js-tabs';
import { type ColorValue, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, type IconName } from '../../src/components';
import { fonts, useTheme } from '../../src/theme';

function tabIcon(name: IconName, focusedName: IconName) {
  function TabIcon({ color, focused }: { color: ColorValue; focused: boolean }) {
    const { colors } = useTheme();
    return (
      <View style={styles.icon}>
        {focused ? <View style={[styles.marker, { backgroundColor: colors.tape }]} /> : null}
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
        tabBarActiveTintColor: colors.text,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: {
          backgroundColor: colors.background,
          borderTopColor: colors.line,
          height: 68 + insets.bottom,
        },
        tabBarLabelStyle: { fontFamily: fonts.textBold, fontWeight: 'normal', fontSize: 13 },
        tabBarIconStyle: styles.icon,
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
  icon: { width: 72, height: 36, alignItems: 'center', justifyContent: 'flex-end' },
  marker: { position: 'absolute', top: -5, left: 0, right: 0, height: 3 },
});
