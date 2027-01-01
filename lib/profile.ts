import { supabase } from './supabase';

export type AccountType = 'user' | 'transporter';

export type SoftypayProfile = {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  account_type: AccountType;
  identity_verified: boolean;
  biometric_enabled: boolean;
  gender?: string;
  date_of_birth?: string;
  address?: string;
  avatar_url?: string | null;
};

export type SoftypayWallet = {
  balance: number;
  currency: string;
  status: string;
};

export async function fetchOwnProfile(): Promise<SoftypayProfile | null> {
  if (!supabase) return null;
  try {
    const { data: sessionData } = await supabase.auth.getSession();
    const user = sessionData.session?.user;
    if (!user) return null;

    const { data, error } = await supabase
      .from('profiles')
      .select('id, first_name, last_name, email, phone, account_type, identity_verified, biometric_enabled, gender, date_of_birth, address, avatar_url')
      .eq('id', user.id)
      .maybeSingle<SoftypayProfile>();
    if (error || !data) {
      return fallbackProfile(user);
    }
    return data;
  } catch {
    return null;
  }
}

function fallbackProfile(user: { id: string; email?: string; user_metadata?: Record<string, unknown> }): SoftypayProfile {
  const metadata = user.user_metadata ?? {};
  const fullName = typeof metadata.full_name === 'string' ? metadata.full_name.trim() : '';
  const parts = fullName ? fullName.split(/\s+/) : [];
  return {
    id: user.id,
    first_name: parts[0] ?? '',
    last_name: parts.slice(1).join(' ') || (parts[0] ?? ''),
    email: typeof user.email === 'string' ? user.email : '',
    phone: typeof metadata.phone === 'string' ? metadata.phone : '',
    account_type: metadata.account_type === 'transporter' ? 'transporter' : 'user',
    identity_verified: false,
    biometric_enabled: false,
  };
}

export async function fetchOwnWallet(): Promise<SoftypayWallet | null> {
  if (!supabase) return null;
  try {
    const { data: sessionData } = await supabase.auth.getSession();
    const user = sessionData.session?.user;
    if (!user) return null;

    const { data, error } = await supabase
      .from('wallets')
      .select('balance, currency, status')
      .eq('user_id', user.id)
      .maybeSingle<{ balance: number; currency: string; status: string }>();
    if (error || !data) return null;
    return data;
  } catch {
    return null;
  }
}

export function formatNaira(amount: number): string {
  return `₦${amount.toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function initialsFor(firstName: string, lastName: string, email: string): string {
  const first = firstName.trim()[0];
  const last = lastName.trim()[0];
  if (first && last) return `${first}${last}`.toUpperCase();
  if (first) return first.toUpperCase();
  const emailInitial = email.trim()[0];
  return emailInitial ? emailInitial.toUpperCase() : 'SP';
}

export function greetingFor(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning,';
  if (hour < 17) return 'Good afternoon,';
  return 'Good evening,';
}
