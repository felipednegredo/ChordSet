import {
  DarkTheme,
  DefaultTheme,
  type ErrorBoundaryProps,
  Stack,
  type Theme,
  ThemeProvider,
} from 'expo-router';
import { useFonts } from 'expo-font';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { Suspense, useEffect, useMemo } from 'react';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ErrorState, LoadingView } from '../src/components';
import { DATABASE_NAME } from '../src/database/constants';
import { initializeDatabase } from '../src/database/migrate';
import { SharedTextReceiver } from '../src/features/songs/components/SharedTextReceiver';
import { SettingsProvider } from '../src/features/settings/SettingsProvider';
import { AppThemeProvider, fontAssets, fonts, useTheme } from '../src/theme';

export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  return <ErrorState message={error.message} onRetry={retry} />;
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <SettingsProvider>
        <AppThemeProvider>
          <ThemedApp />
        </AppThemeProvider>
      </SettingsProvider>
    </SafeAreaProvider>
  );
}

function ThemedApp() {
  const { colors, scheme } = useTheme();
  const [fontsLoaded, fontsError] = useFonts(fontAssets);

  const navigationTheme = useMemo<Theme>(() => {
    const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: {
        ...base.colors,
        primary: colors.text,
        background: colors.background,
        card: colors.background,
        text: colors.text,
        border: colors.line,
        notification: colors.chord,
      },
    };
  }, [colors, scheme]);

  useEffect(() => {
    SystemUI.setBackgroundColorAsync(colors.background).catch(() => undefined);
  }, [colors.background]);

  // The fonts come with the app, so this lasts a moment. On error the system font does the job.
  if (!fontsLoaded && !fontsError) return <View style={{ flex: 1, backgroundColor: colors.background }} />;

  return (
    <ThemeProvider value={navigationTheme}>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <Suspense fallback={<LoadingView />}>
        <SQLiteProvider databaseName={DATABASE_NAME} onInit={initializeDatabase} useSuspense>
          <SharedTextReceiver />
          <AppStack />
        </SQLiteProvider>
      </Suspense>
    </ThemeProvider>
  );
}

/**
 * Reads the theme itself: SQLiteProvider is memoised and ignores new children, so
 * colours passed from above would stay as they were when the app opened.
 */
function AppStack() {
  const { colors } = useTheme();
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.background },
        headerTintColor: colors.text,
        headerShadowVisible: false,
        headerTitleStyle: { fontFamily: fonts.condensed, fontWeight: 'normal', fontSize: 22 },
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="song/[id]" options={{ title: '' }} />
      <Stack.Screen name="stage/[id]" options={{ headerShown: false }} />
      <Stack.Screen name="song/new" options={{ title: 'Nova cifra', presentation: 'modal' }} />
      <Stack.Screen name="song/share" options={{ title: 'Compartilhar cifras' }} />
      <Stack.Screen name="song/edit" options={{ title: 'Editar cifra', presentation: 'modal' }} />
      <Stack.Screen
        name="song/add-to-repertoire"
        options={{ title: 'Adicionar ao repertório', presentation: 'modal' }}
      />
      <Stack.Screen name="repertoire/[id]" options={{ title: '' }} />
      <Stack.Screen name="repertoire/new" options={{ title: 'Novo repertório', presentation: 'modal' }} />
      <Stack.Screen name="repertoire/edit" options={{ title: 'Editar repertório', presentation: 'modal' }} />
      <Stack.Screen
        name="repertoire/add-songs"
        options={{ title: 'Adicionar músicas', presentation: 'modal' }}
      />
      <Stack.Screen name="repertoire/entry" options={{ title: 'Ajustes da música', presentation: 'modal' }} />
      <Stack.Screen name="tuner" options={{ title: 'Ferramentas' }} />
      <Stack.Screen name="chords" options={{ title: 'Acordes' }} />
      <Stack.Screen name="trash" options={{ title: 'Lixeira' }} />
      <Stack.Screen name="settings" options={{ title: 'Ajustes', presentation: 'modal' }} />
    </Stack>
  );
}
