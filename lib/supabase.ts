import Constants from 'expo-constants';
import { createClient } from '@supabase/supabase-js';

const environment = typeof process === 'undefined' ? undefined : process.env;
const extra = Constants.expoConfig?.extra as { supabaseUrl?: string; supabaseAnonKey?: string } | undefined;
const supabaseUrl = environment?.EXPO_PUBLIC_SUPABASE_URL ?? environment?.SUPABASE_URL ?? extra?.supabaseUrl;
const supabaseAnonKey = environment?.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? environment?.SUPABASE_ANON_KEY ?? extra?.supabaseAnonKey;

export const supabase = supabaseUrl && supabaseAnonKey
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        autoRefreshToken: true,
        detectSessionInUrl: true,
        persistSession: true,
      },
    })
  : null;
