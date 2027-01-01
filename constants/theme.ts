import { useEffect, useState } from 'react';
import { Appearance, Platform } from 'react-native';

export type ThemePreference = 'light' | 'dark' | 'system';

type ColorRamp = Record<string, string>;
type ThemeColors = {
  heroPanel: string;
  heroPanelBorder: string;
  dockPanel: string;
  primary: ColorRamp;
  secondary: ColorRamp;
  accent: ColorRamp;
  success: ColorRamp;
  warning: ColorRamp;
  error: ColorRamp;
  neutral: ColorRamp;
};

const lightValues: ThemeColors = {
  heroPanel: 'rgba(255,255,255,0.9)',
  heroPanelBorder: 'rgba(255,255,255,0.98)',
  dockPanel: 'rgba(255,255,255,0.96)',
  primary: { 50: '#EEF6FF', 100: '#DDEBFF', 300: '#8DBBFF', 500: '#2F80FF', 600: '#1B6FE8', 700: '#0F5CD0', 900: '#0A2F66' },
  secondary: { 400: '#238BFF', 500: '#14B8FF', 600: '#0B9FE5' },
  accent: { 400: '#64D7FF', 500: '#00C2FF' },
  success: { 50: '#EAFBF4', 500: '#16B875', 700: '#0D8C58' },
  warning: { 50: '#FFF7E7', 500: '#F2A92B', 700: '#B76A04' },
  error: { 50: '#FFF0F1', 500: '#E5484D', 700: '#B72835' },
  neutral: { 0: '#FFFFFF', 50: '#F7F9FD', 100: '#EEF2F8', 200: '#E1E7F0', 300: '#CBD4E1', 400: '#A7B3C5', 500: '#7B879B', 700: '#43516A', 900: '#15213B' },
};

const darkValues: ThemeColors = {
  heroPanel: 'rgba(13,19,28,0.92)',
  heroPanelBorder: 'rgba(67,82,103,0.6)',
  dockPanel: 'rgba(24,32,43,0.97)',
  primary: { 50: '#10284B', 100: '#173A6D', 300: '#6EA9FF', 500: '#4D91FF', 600: '#6EA9FF', 700: '#9AC2FF', 900: '#E7F0FF' },
  secondary: { 400: '#4AA0FF', 500: '#2BC5FF', 600: '#20A9E6' },
  accent: { 400: '#79DDFF', 500: '#36D0FF' },
  success: { 50: '#103326', 500: '#27C98A', 700: '#72E0B3' },
  warning: { 50: '#3A2C13', 500: '#FFC04D', 700: '#FFD98A' },
  error: { 50: '#3A1D23', 500: '#FF7478', 700: '#FFB0B3' },
  neutral: { 0: '#18202B', 50: '#0D131C', 100: '#202B39', 200: '#2C3949', 300: '#435267', 400: '#8291A5', 500: '#AAB6C6', 700: '#D0D9E5', 900: '#F4F7FB' },
};

function cssRamp(ramp: ColorRamp, name: string): ColorRamp {
  const result: ColorRamp = {};
  Object.keys(ramp).forEach((shade) => {
    result[shade] = Platform.OS === 'web' ? `var(--softypay-${name}-${shade})` : ramp[shade];
  });
  return result;
}

function makeColors(values: ThemeColors): ThemeColors {
  const scalar = (value: string, name: string): string => (Platform.OS === 'web' ? `var(--softypay-${name})` : value);
  return {
    heroPanel: scalar(values.heroPanel, 'hero-panel'),
    heroPanelBorder: scalar(values.heroPanelBorder, 'hero-panel-border'),
    dockPanel: scalar(values.dockPanel, 'dock-panel'),
    primary: cssRamp(values.primary, 'primary'),
    secondary: cssRamp(values.secondary, 'secondary'),
    accent: cssRamp(values.accent, 'accent'),
    success: cssRamp(values.success, 'success'),
    warning: cssRamp(values.warning, 'warning'),
    error: cssRamp(values.error, 'error'),
    neutral: cssRamp(values.neutral, 'neutral'),
  };
}

function setWebVariables(values: ThemeColors): void {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return;
  Object.entries(values).forEach(([name, value]) => {
    if (typeof value === 'string') {
      document.documentElement.style.setProperty(`--softypay-${name}`, value);
      return;
    }
    Object.entries(value).forEach(([shade, shadeValue]) => {
      document.documentElement.style.setProperty(`--softypay-${name}-${shade}`, shadeValue);
    });
  });
}

// Read the saved preference synchronously (web localStorage is sync) so the
// very first paint already matches the chosen theme and the OS scheme.
function readInitialPreference(): ThemePreference {
  try {
    if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
      const stored = window.localStorage.getItem('softypay.preference.theme');
      if (stored === 'dark' || stored === 'light' || stored === 'system') return stored;
    }
  } catch {
    // ignore storage failures and fall back to the system scheme
  }
  return 'system';
}

const initialPreference = readInitialPreference();
const initialIsDark = initialPreference === 'dark' || (initialPreference === 'system' && Appearance.getColorScheme() === 'dark');
const initialValues = initialIsDark ? darkValues : lightValues;

export let colors: ThemeColors = makeColors(initialValues);
let themeVersion = 0;
let activePreference: ThemePreference = initialPreference;
const listeners = new Set<(isDark: boolean) => void>();

// Paint the CSS variables before the first render on web so icons, text and
// buttons are never invisible while the async stored preference loads.
setWebVariables(initialValues);

// Keep live-following the device scheme (system default) even before the root
// layout mounts its own listener, and sync across browser tabs.
if (Platform.OS === 'web' && typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
  try {
    const schemeQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const onSchemeChange = (event: MediaQueryListEvent): void => {
      if (activePreference === 'system') {
        applyThemePreference('system', event.matches);
      }
    };
    if (typeof schemeQuery.addEventListener === 'function') {
      schemeQuery.addEventListener('change', onSchemeChange);
    }
    window.addEventListener('storage', (event) => {
      if (event.key === 'softypay.preference.theme' && event.newValue) {
        const next = event.newValue;
        if (next === 'dark' || next === 'light' || next === 'system') {
          applyThemePreference(next);
        }
      }
    });
  } catch {
    // matchMedia unsupported: the root layout listener still covers changes
  }
}

export function applyThemePreference(preference: ThemePreference, systemIsDark = Appearance.getColorScheme() === 'dark'): void {
  activePreference = preference;
  const isDark = preference === 'dark' || (preference === 'system' && systemIsDark);
  const values = isDark ? darkValues : lightValues;
  setWebVariables(values);
  colors = makeColors(values);
  themeVersion += 1;
  listeners.forEach((listener) => listener(isDark));
}

export function getThemeVersion(): number {
  return themeVersion;
}

export function getActiveThemePreference(): ThemePreference {
  return activePreference;
}

export function subscribeToThemeChange(listener: (isDark: boolean) => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useIsDarkTheme(): boolean {
  const [isDark, setIsDark] = useState(activePreference === 'dark' || (activePreference === 'system' && Appearance.getColorScheme() === 'dark'));
  useEffect(() => subscribeToThemeChange(setIsDark), []);
  return isDark;
}

export const radii = { sm: 12, md: 18, lg: 24, xl: 30, pill: 999 } as const;
export const spacing = { xs: 8, sm: 12, md: 16, lg: 24, xl: 32, xxl: 40 } as const;
