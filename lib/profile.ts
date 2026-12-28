import { supabase } from './supabase';

export type AccountType = 'user' | 'transporter';

export type SoftypayProfile = {
  id: string;
  first_name: string;
  last_name: string;
  account_type: AccountType;
  identity_verified: boolean;
};

export async function fetchOwnProfile(): Promise<SoftypayProfile | null> {
  if (!supabase) return null;
  try {
    const { data: sessionData } = await supabase.auth.getSession();
    if (!sessionData.session?.user) return null;
    const { data, error } = await supabase
      .from('profiles')
      .select('id, first_name, last_name, account_type, identity_verified')
      .eq('id', sessionData.session.user.id)
      .maybeSingle<SoftypayProfile>();
    if (error) return null;
    return data ?? null;
  } catch {
    return null;
  }
}
