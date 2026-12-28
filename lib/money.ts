import { supabase } from './supabase';
import { formatNaira } from './profile';

export { formatNaira };

export type MoneyResult = { ok: true } | { ok: false; error: string };

export type TransactionRow = {
  id: string;
  type: 'funding' | 'transfer_in' | 'transfer_out' | 'payment';
  amount: number;
  currency: string;
  status: 'pending' | 'successful' | 'failed';
  method: string | null;
  counterparty_name: string | null;
  counterparty_email: string | null;
  note: string | null;
  reference: string | null;
  created_at: string;
};

export async function fundWallet(amount: number, method: 'bank_transfer' | 'card'): Promise<MoneyResult> {
  if (!supabase) return { ok: false, error: 'Funding is temporarily unavailable. Please try again shortly.' };
  try {
    const { error } = await supabase.rpc('fund_own_wallet', { p_amount: amount, p_method: method });
    if (error) {
      const message = error.message.includes('Fund between')
        ? error.message
        : 'We could not complete the funding. Check your connection and try again.';
      return { ok: false, error: message };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: 'We could not reach Softypay securely. Check your connection and try again.' };
  }
}

export async function transferFunds(recipient: string, amount: number, note: string): Promise<MoneyResult> {
  if (!supabase) return { ok: false, error: 'Transfers are temporarily unavailable. Please try again shortly.' };
  try {
    const { error } = await supabase.rpc('transfer_own_funds', { p_recipient: recipient, p_amount: amount, p_note: note });
    if (error) {
      const known = [
        'Send between',
        'Enter the recipient',
        'No Softypay account',
        'You cannot send money',
        'Not enough balance',
      ];
      const message = known.some((fragment) => error.message.includes(fragment))
        ? error.message
        : 'We could not complete the transfer. Check your connection and try again.';
      return { ok: false, error: message };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: 'We could not reach Softypay securely. Check your connection and try again.' };
  }
}

export async function fetchRecentTransactions(limit = 10): Promise<TransactionRow[] | null> {
  if (!supabase) return null;
  try {
    const { data: sessionData } = await supabase.auth.getSession();
    if (!sessionData.session) return null;
    const { data, error } = await supabase
      .from('transactions')
      .select('id, type, amount, currency, status, method, counterparty_name, counterparty_email, note, reference, created_at')
      .order('created_at', { ascending: false })
      .limit(limit);
    if (error) return null;
    return data ?? [];
  } catch {
    return null;
  }
}

export function transactionTitle(transaction: TransactionRow): string {
  switch (transaction.type) {
    case 'funding':
      return transaction.method === 'card' ? 'Wallet funded with card' : 'Wallet funded';
    case 'transfer_in':
      return `From ${transaction.counterparty_name ?? 'a Softypay user'}`;
    case 'transfer_out':
      return `To ${transaction.counterparty_name ?? 'a Softypay user'}`;
    default:
      return 'Payment';
  }
}

export function transactionSubtitle(transaction: TransactionRow): string {
  const parts: string[] = [];
  if (transaction.note) parts.push(transaction.note);
  else if (transaction.counterparty_email) parts.push(transaction.counterparty_email);
  else if (transaction.reference) parts.push(`Ref ${transaction.reference.slice(-8)}`);
  if (transaction.status === 'pending') parts.push('Pending');
  return parts.join(' · ');
}

export function formatTransactionTime(iso: string): string {
  const date = new Date(iso);
  const today = new Date();
  const sameDay = date.toDateString() === today.toDateString();
  const time = date.toLocaleTimeString('en-NG', { hour: '2-digit', minute: '2-digit' });
  if (sameDay) return `Today ${time}`;
  return `${date.toLocaleDateString('en-NG', { day: 'numeric', month: 'short' })} ${time}`;
}
