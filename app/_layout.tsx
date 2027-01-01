import { useEffect, useState } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Appearance } from 'react-native';
import { Asset } from 'expo-asset';
import { useFrameworkReady } from '@/hooks/useFrameworkReady';
import { applyThemePreference, getActiveThemePreference, getThemeVersion, subscribeToThemeChange } from '@/constants/theme';
import { readThemePreference } from '@/lib/preferences';

const logoImage = require('@/assets/images/file_0000000062ac91f4acac5cb41b5001d4.png');
const heroImage = require('@/assets/images/file_00000000c1e891f4920ad167b7a41249.png');

let preloadStarted = false;

export default function RootLayout() {
  useFrameworkReady();
  const [themeVersion, setThemeVersion] = useState(getThemeVersion());
  const [darkMode, setDarkMode] = useState(false);

  // Start decoding the logo and hero image at app start so the loader logo and
  // landing background always render, even on weak connections.
  useEffect(() => {
    let mounted = true;
    void readThemePreference().then((preference) => {
      if (!mounted) return;
      applyThemePreference(preference, Appearance.getColorScheme() === 'dark');
      setDarkMode(preference === 'dark' || (preference === 'system' && Appearance.getColorScheme() === 'dark'));
      setThemeVersion(getThemeVersion());
    });
    const appearanceSubscription = Appearance.addChangeListener((preferences) => {
      applyThemePreference(getActiveThemePreference(), preferences.colorScheme === 'dark');
    });
    const unsubscribe = subscribeToThemeChange((isDark) => {
      setDarkMode(isDark);
      setThemeVersion(getThemeVersion());
    });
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
      <Stack key={themeVersion} screenOptions={{ headerShown: false }}>
        <Stack.Screen name="+not-found" />
      </Stack>
      <StatusBar style={darkMode ? 'light' : 'dark'} />
    </>
  );
}
