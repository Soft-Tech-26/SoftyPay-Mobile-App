import { supabase } from './supabase';
import Constants from 'expo-constants';

const extra = Constants.expoConfig?.extra as { supabaseUrl?: string } | undefined;
const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL ?? extra?.supabaseUrl;

export type VirtualAccount = {
  id: string;
  bank_name: string | null;
  account_name: string | null;
  account_number: string | null;
  currency: string;
  assignment_status: 'pending' | 'assigned' | 'failed';
  active: boolean;
  assigned: boolean;
};

export type VirtualAccountState = {
  virtualAccount: VirtualAccount | null;
  identityVerified: boolean;
};

async function authedFetch(path: string, accessToken: string, init?: RequestInit): Promise<Response> {
  return fetch(`${supabaseUrl}/functions/v1/${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });
}

export async function fetchVirtualAccount(): Promise<VirtualAccountState | null> {
  if (!supabase || !supabaseUrl) return null;
  try {
    const { data: sessionData } = await supabase.auth.getSession();
    const accessToken = sessionData.session?.access_token;
    if (!accessToken) return null;

    const response = await authedFetch('get-virtual-account', accessToken);
    if (!response.ok) return null;
    const payload = await response.json().catch(() => null);
    if (!payload || typeof payload !== 'object') return null;
    return payload as VirtualAccountState;
  } catch {
    return null;
  }
}

export type RequestAccountInput = {
  bvn: string;
  accountNumber: string;
  bankCode: string;
};

export type RequestAccountResult =
  | { ok: true; virtualAccount: VirtualAccount | null; inProgress: boolean }
  | { ok: false; error: string; state: string };

export async function requestVirtualAccount({
  bvn,
  accountNumber,
  bankCode,
}: RequestAccountInput): Promise<RequestAccountResult> {
  if (!supabase || !supabaseUrl) {
    return { ok: false, error: 'Bank account creation is temporarily unavailable. Please try again shortly.', state: 'error' };
  }
  try {
    const { data: sessionData } = await supabase.auth.getSession();
    const accessToken = sessionData.session?.access_token;
    if (!accessToken) {
      return { ok: false, error: 'Please log in again to continue.', state: 'error' };
    }

    const response = await authedFetch('create-virtual-account', accessToken, {
      method: 'POST',
      body: JSON.stringify({ bvn, account_number: accountNumber, bank_code: bankCode, consent: true }),
    });

    const payload = await response.json().catch(() => null);
    if (!response.ok || !payload || typeof payload !== 'object') {
      const message = typeof (payload as { error?: unknown })?.error === 'string'
        ? (payload as { error: string }).error
        : 'We could not start your bank account request. Please try again.';
      const state = typeof (payload as { state?: unknown })?.state === 'string'
        ? (payload as { state: string }).state
        : 'error';
      return { ok: false, error: message, state };
    }

    const success = payload as { virtualAccount?: VirtualAccount | null; state?: string };
    return {
      ok: true,
      virtualAccount: success.virtualAccount ?? null,
      inProgress: success.state === 'assignment_in_progress' || success.virtualAccount?.assignment_status === 'pending',
    };
  } catch {
    return { ok: false, error: 'We could not reach the bank securely. Check your connection and try again.', state: 'error' };
  }
}
