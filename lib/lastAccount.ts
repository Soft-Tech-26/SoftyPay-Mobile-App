import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { supabase } from './supabase';

/*
Remembers the account that last used THIS device so the app can open with the
Opay-style "welcome back" sheet (avatar, masked email, fingerprint, or
password). Only non-sensitive display data is stored here; the session itself
lives in the Supabase secure storage.
*/

const LAST_USER_KEY = 'softypay.lastuser';

export type LastAccount = {
  userId: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  fingerprintEnabled: boolean;
  avatarUrl?: string | null;
};

export async function saveLastAccount(account: LastAccount): Promise<void> {
  try {
    const payload = JSON.stringify(account);
    if (Platform.OS === 'web') {
      window.localStorage.setItem(LAST_USER_KEY, payload);
    } else {
      await SecureStore.setItemAsync(LAST_USER_KEY, payload);
    }
  } catch {
    // not critical: the app falls back to the full login form
  }
}

export async function readLastAccount(): Promise<LastAccount | null> {
  try {
    const raw = Platform.OS === 'web'
      ? window.localStorage.getItem(LAST_USER_KEY)
      : await SecureStore.getItemAsync(LAST_USER_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LastAccount>;
    if (typeof parsed.userId !== 'string' || !parsed.userId) return null;
    return {
      userId: parsed.userId,
      firstName: typeof parsed.firstName === 'string' ? parsed.firstName : '',
      lastName: typeof parsed.lastName === 'string' ? parsed.lastName : '',
      email: typeof parsed.email === 'string' ? parsed.email : '',
      phone: typeof parsed.phone === 'string' ? parsed.phone : '',
      fingerprintEnabled: parsed.fingerprintEnabled === true,
      avatarUrl: typeof parsed.avatarUrl === 'string' && parsed.avatarUrl ? parsed.avatarUrl : null,
    };
  } catch {
    return null;
  }
}

export async function clearLastAccount(): Promise<void> {
  try {
    if (Platform.OS === 'web') window.localStorage.removeItem(LAST_USER_KEY);
    else await SecureStore.deleteItemAsync(LAST_USER_KEY);
  } catch {
    // nothing to clean
  }
}

export function maskEmail(email: string): string {
  const [name, domain] = email.split('@');
  if (!name || !domain) return email;
  const visible = name.slice(0, Math.min(2, name.length));
  const stars = '*'.repeat(Math.max(3, name.length - 2));
  return `${visible}${stars}@${domain}`;
}
