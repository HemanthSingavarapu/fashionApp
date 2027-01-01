import React, { useEffect, useRef } from 'react';
import { View, ActivityIndicator, StyleSheet, AppState } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import * as Updates from 'expo-updates';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import {
  useFonts,
  Outfit_300Light,
  Outfit_400Regular,
  Outfit_500Medium,
  Outfit_600SemiBold,
  Outfit_700Bold,
} from '@expo-google-fonts/outfit';
import { AuthProvider } from './src/context/AuthContext';
import { StoreProvider } from './src/context/StoreContext';
import { ThemeProvider, useTheme } from './src/context/ThemeContext';
import { AppNavigator } from './src/navigation/AppNavigator';
import { AtelierPromptHost } from './src/components/AtelierPrompt';
import { COLORS } from './src/constants/theme';

const AppShell: React.FC = () => {
  const { isDark, colors } = useTheme();
  const checkingUpdateRef = useRef(false);

  useEffect(() => {
    SystemUI.setBackgroundColorAsync(colors.background).catch(() => {});
  }, [colors.background]);

  // Auto-check & apply EAS OTA updates on launch and when returning to foreground
  useEffect(() => {
    if (__DEV__ || !Updates.isEnabled) return;

    const checkAndApply = async () => {
      if (checkingUpdateRef.current) return;
      checkingUpdateRef.current = true;
      try {
        const res = await Updates.checkForUpdateAsync();
        if (res.isAvailable) {
          await Updates.fetchUpdateAsync();
          await Updates.reloadAsync();
        }
      } catch {
        // Silent failure when offline or rate-limited
      } finally {
        checkingUpdateRef.current = false;
      }
    };

    // Delay fallback cold check slightly so Smart Splash handles initial launch first
    const initTimer = setTimeout(checkAndApply, 4000);
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') checkAndApply();
    });
    return () => {
      clearTimeout(initTimer);
      sub.remove();
    };
  }, []);

  return (
    <View style={[styles.shell, { backgroundColor: colors.background }]}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <AppNavigator />
      <AtelierPromptHost />
    </View>
  );
};

export default function App() {
  const [fontsLoaded, fontError] = useFonts({
    Outfit_300Light,
    Outfit_400Regular,
    Outfit_500Medium,
    Outfit_600SemiBold,
    Outfit_700Bold,
  });

  if (!fontsLoaded && !fontError) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AuthProvider>
          <StoreProvider>
            <AppShell />
          </StoreProvider>
        </AuthProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  shell: {
    flex: 1,
  },
  loader: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.background,
  },
});
