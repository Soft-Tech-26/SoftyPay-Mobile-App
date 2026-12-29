import * as Linking from 'expo-linking';
import { supabase } from './supabase';
import { canUnlockWithBiometrics, clearBiometricDeviceState } from './biometric';
import { clearLastAccount, saveLastAccount } from './lastAccount';
import { recordCurrentDeviceSession, revokeCurrentDeviceSession } from './sessions';

type LoginInput = {
  credential: string;
  password: string;
};

type RegistrationInput = {
  accountType: 'user' | 'transporter';
  fullName: string;
  email: string;
  phone: string;
  password: string;
};

type AuthResult = {
  error: string | null;
  requiresConfirmation: boolean;
  userId?: string | null;
};

function authError(message: string): AuthResult {
  return { error: message, requiresConfirmation: false };
}

function readableAuthError(message: string): string {
  const normalized = message.toLowerCase();
  if (normalized.includes('email not confirmed')) {
    return 'Your email is not confirmed yet. Check your inbox for the Softypay confirmation link, then log in.';
  }
  if (normalized.includes('invalid login credentials') || normalized.includes('invalid credentials')) {
    return 'Those details do not match an account. Check your email and password, or reset your password if you have forgotten it.';
  }
  if (normalized.includes('user already registered')) {
    return 'An account with this email already exists. Try logging in instead.';
  }
  if (normalized.includes('password')) {
    return 'Use a password with at least six characters.';
  }
  return 'We could not complete that request. Check your connection and try again.';
}

/*
Accounts created before the profiles/wallets tables existed have no rows, so the
home screen would show nothing. This asks the database to fill in the missing
profile and wallet for the signed-in user from their signup metadata.
*/
async function ensureAccountData(): Promise<void> {
  if (!supabase) return;
  try {
    await supabase.rpc('ensure_own_profile');
  } catch {
    // older account keeps its metadata fallback; not fatal
  }
}

/*
After sign-in, remember this account on this device so the next app open shows
the welcome-back sheet (avatar, masked email, fingerprint). The fingerprint flag
reflects what THIS device can actually do, not just the account preference.
*/
async function rememberLastAccount(userId: string): Promise<void> {
  if (!supabase) return;
  try {
    const { data: sessionData } = await supabase.auth.getSession();
    const user = sessionData.session?.user;
    const metadata = user?.user_metadata ?? {};
    const fullName = typeof metadata.full_name === 'string' ? metadata.full_name.trim() : '';
    const parts = fullName ? fullName.split(/\s+/) : [];
    const fingerprint = await canUnlockWithBiometrics(userId);
    await saveLastAccount({
      userId,
      firstName: parts[0] ?? '',
      lastName: parts.slice(1).join(' ') || (parts[0] ?? ''),
      email: typeof user?.email === 'string' ? user.email : '',
      phone: typeof metadata.phone === 'string' ? metadata.phone : '',
      fingerprintEnabled: fingerprint,
    });
  } catch {
    // falling back to the full login form is always acceptable
  }
}

export async function logIn({ credential, password }: LoginInput): Promise<AuthResult> {
  if (!supabase) return authError('Sign in is temporarily unavailable. Please try again shortly.');

  const credentials = credential.includes('@')
    ? { email: credential.trim(), password }
    : { phone: credential.trim(), password };

  try {
    const { data, error } = await supabase.auth.signInWithPassword(credentials);
    if (error) return authError(readableAuthError(error.message));
    await ensureAccountData();
    await recordCurrentDeviceSession();
    const userId = data.user?.id ?? null;
    if (userId) await rememberLastAccount(userId);
    return { error: null, requiresConfirmation: false, userId };
  } catch {
    return authError('We could not reach Softypay securely. Check your connection and try again.');
  }
}

export async function logOut(): Promise<void> {
  if (!supabase) return;
  try {
    const { data } = await supabase.auth.getSession();
    const userId = data.session?.user?.id;
    if (userId) await clearBiometricDeviceState(userId);
    await revokeCurrentDeviceSession();
  } catch {
    // sign-out proceeds even if the local cleanup fails
  }
  await clearLastAccount();
  await supabase.auth.signOut();
}

async function resolveResetRedirect(): Promise<string> {
  try {
    const redirectTo = Linking.createURL('/reset-password');
    if (redirectTo && !redirectTo.startsWith('/')) return redirectTo;
  } catch {
    // fall back to the relative route below
  }
  return '/reset-password';
}

export async function requestPasswordReset(email: string): Promise<AuthResult> {
  if (!supabase) return authError('Password recovery is temporarily unavailable. Please try again shortly.');

  try {
    const redirectTo = await resolveResetRedirect();
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo });
    if (error) return authError('We could not send the reset link. Check the email address and try again.');
    return {
      error: null,
      requiresConfirmation: true,
    };
  } catch {
    return authError('We could not reach Softypay securely. Check your connection and try again.');
  }
}

export async function register({ accountType, fullName, email, phone, password }: RegistrationInput): Promise<AuthResult> {
  if (!supabase) return authError('Registration is temporarily unavailable. Please try again shortly.');

  try {
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: {
          account_type: accountType,
          full_name: fullName.trim(),
          phone: phone.trim(),
        },
      },
    });

    if (error) return authError(readableAuthError(error.message));
    if (!data.session) return { error: 'Your account was created. Check your email to finish verification before logging in.', requiresConfirmation: true };
    const userId = data.user?.id ?? null;
    await recordCurrentDeviceSession();
    if (userId) await rememberLastAccount(userId);
    return { error: null, requiresConfirmation: false, userId };
  } catch {
    return authError('We could not reach Softypay securely. Check your connection and try again.');
  }
}
