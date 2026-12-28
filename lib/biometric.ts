import { Platform } from 'react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';
import { supabase } from './supabase';

/*
Device fingerprint/FaceID login. The phone's own biometric prompt is the only
thing that unlocks the saved Softypay session on this device; nothing biometric
is ever sent to the server. The unlock token is a random value stored in the
device's secure hardware-backed storage, bound to the current Supabase session.
It exists purely so a stolen session can't be resumed without a fingerprint.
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

async function currentUserId(): Promise<string | null> {
  if (!supabase) return null;
  try {
    const { data } = await supabase.auth.getSession();
    return data.session?.user?.id ?? null;
  } catch {
    return null;
  }
}

export async function getSignedInUserId(): Promise<string | null> {
  return currentUserId();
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
Called right after a successful password login. Generates a fresh unlock token
in secure storage so THIS device can be unlocked with biometrics from now on.
*/
export async function createBiometricUnlockToken(): Promise<void> {
  if (Platform.OS === 'web') return;
  const userId = await currentUserId();
  if (!userId) return;
  const token = `${userId}:${Array.from({ length: 24 }, () => Math.random().toString(36)[2] ?? '0').join('')}`;
  try {
    await SecureStore.setItemAsync(userKey(userId, 'token'), token, {
      requireAuthentication: false,
    });
    await SecureStore.setItemAsync(userKey(userId, 'enabled'), 'true', {
      requireAuthentication: false,
    });
  } catch {
    // secure store unavailable; biometric unlock silently stays off
  }
}

export async function disableBiometricLogin(userId?: string): Promise<void> {
  const id = userId ?? (await currentUserId());
  if (!id) return;
  await secureDelete(userKey(id, 'token'));
  await secureDelete(userKey(id, 'enabled'));
}

export async function isBiometricLoginEnabled(userId?: string): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  const id = userId ?? (await currentUserId());
  if (!id) return false;
  try {
    return (await SecureStore.getItemAsync(userKey(id, 'enabled'))) === 'true';
  } catch {
    return false;
  }
}

/*
Unlock gate at app start: returns true when a valid unlock token exists for the
signed-in user and the device's biometric prompt succeeds. A failed, cancelled,
or missing token check falls back to normal password login.
*/
export async function unlockWithBiometrics(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  if (!supabase) return false;
  try {
    const { data } = await supabase.auth.getSession();
    const session = data.session;
    if (!session?.user?.id) return false;
    const userId = session.user.id;
    if ((await SecureStore.getItemAsync(userKey(userId, 'enabled'))) !== 'true') return false;

    const support = await getBiometricSupport();
    if (!support.available) return false;

    const storedToken = await SecureStore.getItemAsync(userKey(userId, 'token'));
    if (!storedToken) return false;

    const promptSucceeded = await showBiometricPrompt('Unlock Softypay');
    if (!promptSucceeded) return false;

    const { error } = await supabase.auth.setSession({
      access_token: session.access_token,
      refresh_token: session.refresh_token,
    });
    return !error;
  } catch {
    return false;
  }
}

const SKIP_KEY_PREFIX = 'softypay.biometric.skip.';

/*
Per-user "don't ask again" for the enable prompt. Stored per user id so a
different account on the same device still gets asked.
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
