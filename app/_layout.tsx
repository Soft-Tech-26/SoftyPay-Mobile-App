import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Asset } from 'expo-asset';
import { useFrameworkReady } from '@/hooks/useFrameworkReady';

const logoImage = require('@/assets/images/file_0000000062ac91f4acac5cb41b5001d4.png');
const heroImage = require('@/assets/images/file_00000000c1e891f4920ad167b7a41249.png');

let preloadStarted = false;

export default function RootLayout() {
  useFrameworkReady();

  // Start decoding the logo and hero image at app start so the loader logo and
  // landing background always render, even on weak connections.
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
      <StatusBar style="auto" />
    </>
  );
}
