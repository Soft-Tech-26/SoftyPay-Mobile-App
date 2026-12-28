import Constants from 'expo-constants';
import { createClient } from '@supabase/supabase-js';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const environment = typeof process === 'undefined' ? undefined : process.env;
const extra = Constants.expoConfig?.extra as { supabaseUrl?: string; supabaseAnonKey?: string } | undefined;
const supabaseUrl = environment?.EXPO_PUBLIC_SUPABASE_URL ?? environment?.SUPABASE_URL ?? extra?.supabaseUrl;
const supabaseAnonKey = environment?.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? environment?.SUPABASE_ANON_KEY ?? extra?.supabaseAnonKey;

/*
Supabase's default browser storage does not exist in React Native, which made
sessions memory-only (logged-in state vanished between app starts and token
refresh could fail with request errors). SecureStore gives every device a real,
encrypted session store; the web build keeps plain localStorage.
*/
const nativeStorage = {
  getItem: async (key: string): Promise<string | null> => {
    try {
      return await SecureStore.getItemAsync(key);
    } catch {
      return null;
    }
  },
  setItem: async (key: string, value: string): Promise<void> => {
    try {
      await SecureStore.setItemAsync(key, value);
    } catch {
      // storage unavailable; session stays memory-only for this run
    }
  },
  removeItem: async (key: string): Promise<void> => {
    try {
      await SecureStore.deleteItemAsync(key);
    } catch {
      // nothing to remove
    }
  },
};

export const supabase = supabaseUrl && supabaseAnonKey
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        autoRefreshToken: true,
        detectSessionInUrl: true,
        persistSession: true,
        ...(Platform.OS === 'web' ? {} : { storage: nativeStorage }),
      },
    })
  : null;
