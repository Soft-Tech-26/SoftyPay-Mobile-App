import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { supabase } from './supabase';

const deviceKeyName = 'softypay.device.key';

export type DeviceSession = {
  id: string;
  device_key: string;
  device_name: string;
  device_type: string;
  login_at: string;
  last_seen_at: string;
  revoked_at: string | null;
};

function createDeviceKey(): string {
  const cryptoObject = globalThis.crypto as Crypto & { randomUUID?: () => string } | undefined;
  if (cryptoObject?.randomUUID) return cryptoObject.randomUUID();
  return `${Date.now()}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
}

export async function readDeviceKey(): Promise<string | null> {
  try {
    return Platform.OS === 'web'
      ? globalThis.localStorage.getItem(deviceKeyName)
      : await SecureStore.getItemAsync(deviceKeyName);
  } catch {
    return null;
  }
}

async function saveDeviceKey(value: string): Promise<void> {
  try {
    if (Platform.OS === 'web') globalThis.localStorage.setItem(deviceKeyName, value);
    else await SecureStore.setItemAsync(deviceKeyName, value);
  } catch {
    return;
  }
}

export async function getDeviceKey(): Promise<string> {
  const existing = await readDeviceKey();
  if (existing) return existing;
  const created = createDeviceKey();
  await saveDeviceKey(created);
  return created;
}

export function getDeviceDetails(): { name: string; type: string } {
  if (Platform.OS === 'android') return { name: 'Android device', type: 'android' };
  if (Platform.OS === 'ios') return { name: 'iPhone or iPad', type: 'ios' };
  return { name: 'Web browser', type: 'web' };
}

export async function recordCurrentDeviceSession(): Promise<string | null> {
  if (!supabase) return null;
  const deviceKey = await getDeviceKey();
  const details = getDeviceDetails();
  try {
    const { data, error } = await supabase.rpc('record_own_device_session', {
      p_device_key: deviceKey,
      p_device_name: details.name,
      p_device_type: details.type,
    });
    if (error || typeof data !== 'string') return null;
    return data;
  } catch {
    return null;
  }
}

export async function fetchActiveDeviceSessions(): Promise<DeviceSession[]> {
  if (!supabase) return [];
  try {
    const { data, error } = await supabase
      .from('device_sessions')
      .select('id, device_key, device_name, device_type, login_at, last_seen_at, revoked_at')
      .is('revoked_at', null)
      .order('last_seen_at', { ascending: false });
    if (error || !Array.isArray(data)) return [];
    return data as DeviceSession[];
  } catch {
    return [];
  }
}

export async function revokeDeviceSession(sessionId: string): Promise<boolean> {
  if (!supabase) return false;
  try {
    const { error } = await supabase.rpc('revoke_own_device_session', { p_session_id: sessionId });
    return !error;
  } catch {
    return false;
  }
}

export async function revokeCurrentDeviceSession(): Promise<void> {
  if (!supabase) return;
  const deviceKey = await readDeviceKey();
  if (!deviceKey) return;
  try {
    const { data } = await supabase
      .from('device_sessions')
      .select('id')
      .eq('device_key', deviceKey)
      .is('revoked_at', null)
      .maybeSingle<{ id: string }>();
    if (data?.id) await revokeDeviceSession(data.id);
  } catch {
    return;
  }
}
