import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

export type ThemePreference = 'light' | 'dark' | 'system';
export type NotificationPreferences = { payments: boolean; messages: boolean };

const themeKey = 'softypay.preference.theme';
const notificationsKey = 'softypay.preference.notifications';

async function read(key: string): Promise<string | null> {
  if (Platform.OS === 'web') {
    try { return globalThis.localStorage.getItem(key); } catch { return null; }
  }
  try { return await SecureStore.getItemAsync(key); } catch { return null; }
}

async function write(key: string, value: string): Promise<void> {
  if (Platform.OS === 'web') {
    try { globalThis.localStorage.setItem(key, value); } catch { return; }
    return;
  }
  try { await SecureStore.setItemAsync(key, value); } catch { return; }
}

export async function readThemePreference(): Promise<ThemePreference> {
  const value = await read(themeKey);
  return value === 'dark' || value === 'light' ? value : 'system';
}

export async function saveThemePreference(value: ThemePreference): Promise<void> {
  await write(themeKey, value);
}

export async function readNotificationPreferences(): Promise<NotificationPreferences> {
  const value = await read(notificationsKey);
  if (!value) return { payments: true, messages: true };
  try {
    const parsed: unknown = JSON.parse(value);
    if (typeof parsed === 'object' && parsed !== null) {
      const preferences = parsed as Partial<NotificationPreferences>;
      return { payments: preferences.payments !== false, messages: preferences.messages !== false };
    }
  } catch {
    return { payments: true, messages: true };
  }
  return { payments: true, messages: true };
}

export async function saveNotificationPreferences(value: NotificationPreferences): Promise<void> {
  await write(notificationsKey, JSON.stringify(value));
}

export type AppSettings = {
  autoLogoutMinutes: number | null;
  securityQuestions: Array<{ question: string; answer: string }>;
  paymentPin: string | null;
  fingerprintPayment: boolean;
  emailSecurity: boolean;
  emailTransactions: boolean;
  emailPromotions: boolean;
};

const settingsKey = 'softypay.settings.v1';

const defaultSettings: AppSettings = {
  autoLogoutMinutes: null,
  securityQuestions: [],
  paymentPin: null,
  fingerprintPayment: false,
  emailSecurity: true,
  emailTransactions: true,
  emailPromotions: false,
};

export async function readAppSettings(): Promise<AppSettings> {
  const value = await read(settingsKey);
  if (!value) return { ...defaultSettings };
  try {
    const parsed: unknown = JSON.parse(value);
    if (typeof parsed === 'object' && parsed !== null) {
      return { ...defaultSettings, ...(parsed as Partial<AppSettings>) };
    }
  } catch {
    return { ...defaultSettings };
  }
  return { ...defaultSettings };
}

export async function saveAppSettings(settings: AppSettings): Promise<void> {
  await write(settingsKey, JSON.stringify(settings));
}
