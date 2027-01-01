import { useEffect, useState } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Appearance } from 'react-native';
import { Asset } from 'expo-asset';
import { useFrameworkReady } from '@/hooks/useFrameworkReady';
import { applyThemePreference, getActiveThemePreference, subscribeToThemeChange } from '@/constants/theme';
import { readThemePreference } from '@/lib/preferences';

const logoImage = require('@/assets/images/file_0000000062ac91f4acac5cb41b5001d4.png');
const heroImage = require('@/assets/images/file_00000000c1e891f4920ad167b7a41249.png');

let preloadStarted = false;

export default function RootLayout() {
  useFrameworkReady();
  const [darkMode, setDarkMode] = useState(false);

  useEffect(() => {
    let mounted = true;
    void readThemePreference().then((preference) => {
      if (!mounted) return;
      applyThemePreference(preference, Appearance.getColorScheme() === 'dark');
    });
    const appearanceSubscription = Appearance.addChangeListener((preferences) => {
      applyThemePreference(getActiveThemePreference(), preferences.colorScheme === 'dark');
    });
    // Only the status bar needs React state: screens recolor themselves through
    // the theme CSS variables, so no remount (and no data reload) is needed.
    const unsubscribe = subscribeToThemeChange(setDarkMode);
    return () => {
      mounted = false;
      unsubscribe();
      appearanceSubscription.remove();
    };
  }, []);

  useEffect(() => {
    if (preloadStarted) return;
    preloadStarted = true;
    Asset.loadAsync([logoImage, heroImage]).catch(() => undefined);
  }, []);

  return (
    <>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="+not-found" />
      </Stack>
      <StatusBar style={darkMode ? 'light' : 'dark'} />
    </>
  );
}
