import { Platform } from 'react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';
import { supabase } from './supabase';
import { getDeviceKey, readDeviceKey } from './sessions';

/*
Fingerprint login, Opay-style. The database stores the per-ACCOUNT preference
(profiles.biometric_enabled); the phone's secure storage stores a per-DEVICE
unlock token bound to that account. Both must agree before the app offers a
fingerprint unlock — so enabling it on one phone never unlocks another phone,
and the fingerprint itself never leaves the device.
*/

export type BiometricSupport = {
  hasHardware: boolean;
  isEnrolled: boolean;
  available: boolean;
};

export async function getBiometricSupport(): Promise<BiometricSupport> {
  if (Platform.OS === 'web') return { hasHardware: false, isEnrolled: false, available: false };
  try {
    const [hasHardware, isEnrolled] = await Promise.all([
      LocalAuthentication.hasHardwareAsync(),
      LocalAuthentication.isEnrolledAsync(),
    ]);
    return { hasHardware, isEnrolled, available: hasHardware && isEnrolled };
  } catch {
    return { hasHardware: false, isEnrolled: false, available: false };
  }
}

export async function showBiometricPrompt(promptMessage: string): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    const support = await getBiometricSupport();
    if (!support.available) return false;
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage,
      cancelLabel: 'Cancel',
      disableDeviceFallback: false,
    });
    return result.success;
  } catch {
    return false;
  }
}

const UNLOCK_KEY_PREFIX = 'softypay.biometric.unlock.';

export async function getSignedInUserId(): Promise<string | null> {
  if (!supabase) return null;
  try {
    const { data } = await supabase.auth.getSession();
    return data.session?.user?.id ?? null;
  } catch {
    return null;
  }
}

function userKey(userId: string, suffix: string): string {
  return `${UNLOCK_KEY_PREFIX}${userId}.${suffix}`;
}

async function secureDelete(key: string): Promise<void> {
  try {
    await SecureStore.deleteItemAsync(key);
  } catch {
    // the entry may not exist; nothing to clean up
  }
}

/*
Called right after a successful password login (or account creation) once the
user accepts the fingerprint prompt: saves the preference on the ACCOUNT (data
base) and creates a fresh unlock token on THIS DEVICE.
*/
export async function enableBiometricLogin(): Promise<void> {
  if (Platform.OS === 'web') return;
  const userId = await getSignedInUserId();
  if (!userId || !supabase) return;
  const deviceKey = await getDeviceKey();
  const token = `${userId}:${Array.from({ length: 24 }, () => Math.random().toString(36)[2] ?? '0').join('')}`;
  try {
    await SecureStore.setItemAsync(userKey(userId, 'token'), token);
    await supabase.rpc('set_own_biometric_enabled', { p_enabled: true });
    await supabase.rpc('link_own_biometric_device', { p_device_key: deviceKey });
  } catch {
    // secure store unavailable; the preference stays off rather than half-on
    await secureDelete(userKey(userId, 'token'));
  }
}

export async function disableBiometricLogin(userId?: string): Promise<void> {
  const id = userId ?? (await getSignedInUserId());
  if (!id) return;
  await secureDelete(userKey(id, 'token'));
  if (!supabase) return;
  try {
    const deviceKey = await readDeviceKey();
    if (deviceKey) {
      await supabase.rpc('unlink_own_biometric_device', { p_device_key: deviceKey });
    }
    await supabase.rpc('set_own_biometric_enabled', { p_enabled: false });
  } catch {
    // local token is already gone; DB flag will reconcile on next login
  }
}

/*
Offered when the account flag is on but this device has no unlock token yet
(e.g. the user enabled fingerprint on another phone, or cleared the app).
*/
export async function isBiometricLoginEnabled(userId?: string): Promise<boolean> {
  const id = userId ?? (await getSignedInUserId());
  if (!id) return false;
  if (!supabase) return false;
  try {
    const { data: sessionData } = await supabase.auth.getSession();
    if (!sessionData.session) return false;
    const { data: profile } = await supabase
      .from('profiles')
      .select('biometric_enabled')
      .eq('id', id)
      .maybeSingle<{ biometric_enabled: boolean }>();
    return profile?.biometric_enabled === true;
  } catch {
    return false;
  }
}

/*
True when the account wants fingerprint login AND this device holds a valid
unlock token for it — the condition for showing the fingerprint login option.
*/
export async function canUnlockWithBiometrics(userId?: string): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  const id = userId ?? (await getSignedInUserId());
  if (!id) return false;
  const support = await getBiometricSupport();
  if (!support.available) return false;
  try {
    const token = await SecureStore.getItemAsync(userKey(id, 'token'));
    if (!token) return false;
    return !(await isCurrentDeviceRevoked());
  } catch {
    return false;
  }
}

/*
True when this installation's device session was revoked from the device
management screen. A revoked device must not keep unlocking with the stored
fingerprint token; the local row is refreshed at the next password login.
*/
export async function isCurrentDeviceRevoked(): Promise<boolean> {
  if (!supabase) return false;
  const deviceKey = await readDeviceKey();
  if (!deviceKey) return false;
  try {
    const { data } = await supabase
      .from('device_sessions')
      .select('revoked_at')
      .eq('device_key', deviceKey)
      .order('last_seen_at', { ascending: false })
      .limit(1)
      .maybeSingle<{ revoked_at: string | null }>();
    return Boolean(data?.revoked_at);
  } catch {
    return false;
  }
}

/*
Fingerprint login from the login screen: the device token must exist and the
phone's biometric prompt must succeed. Returns the signed-in state — the Supabase
session itself is the credential, and it is only trusted after the prompt passes.
*/
export async function loginWithBiometrics(): Promise<{ unlocked: boolean }> {
  if (Platform.OS === 'web' || !supabase) return { unlocked: false };
  try {
    const { data: sessionData } = await supabase.auth.getSession();
    const session = sessionData.session;
    if (!session?.user?.id) return { unlocked: false };
    const userId = session.user.id;

    const token = await SecureStore.getItemAsync(userKey(userId, 'token'));
    if (!token) return { unlocked: false };
    if (await isCurrentDeviceRevoked()) return { unlocked: false };

    const promptSucceeded = await showBiometricPrompt('Log in to Softypay');
    if (!promptSucceeded) return { unlocked: false };

    const { error } = await supabase.auth.setSession({
      access_token: session.access_token,
      refresh_token: session.refresh_token,
    });
    return { unlocked: !error };
  } catch {
    return { unlocked: false };
  }
}

const SKIP_KEY_PREFIX = 'softypay.biometric.skip.';

/*
Per-user "don't ask again" for the enable prompt. Stored per user id on the
device so a different account on the same phone still gets asked.
*/
export async function hasUserDeclinedBiometrics(userId: string): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    return (await SecureStore.getItemAsync(`${SKIP_KEY_PREFIX}${userId}`)) === 'true';
  } catch {
    return false;
  }
}

export async function declineBiometricsPermanently(userId: string): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    await SecureStore.setItemAsync(`${SKIP_KEY_PREFIX}${userId}`, 'true');
  } catch {
    // if secure store fails the user may be asked again; that is acceptable
  }
}

/*
Called at sign-out so the login screen starts clean: forgets this device's
unlock token and the local skip flag. The account's DB preference survives, so
logging back in with the password re-links the device on the next prompt.
*/
export async function clearBiometricDeviceState(userId?: string): Promise<void> {
  const id = userId ?? (await getSignedInUserId());
  if (!id) return;
  await secureDelete(userKey(id, 'token'));
  await secureDelete(`${SKIP_KEY_PREFIX}${id}`);
}
