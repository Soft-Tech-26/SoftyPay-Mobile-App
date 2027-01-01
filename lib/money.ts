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

export async function payBill(kind: 'airtime' | 'data' | 'tv' | 'electricity', target: string, amount: number): Promise<MoneyResult> {
  if (!supabase) return { ok: false, error: 'Bill payments are temporarily unavailable. Please try again shortly.' };
  try {
    const { error } = await supabase.rpc('pay_own_bill', { p_kind: kind, p_target: target, p_amount: amount });
    if (error) {
      const known = ['Choose a valid bill', 'Enter an amount between', 'Enter the valid number', 'Not enough balance'];
      const message = known.some((fragment) => error.message.includes(fragment))
        ? error.message
        : 'We could not complete this payment. Check your connection and try again.';
      return { ok: false, error: message };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: 'We could not reach Softypay securely. Check your connection and try again.' };
  }
}

export type WithdrawalInput = {
  bankName: string;
  bankCode: string;
  accountNumber: string;
  accountName: string;
  amount: number;
};

export async function requestWithdrawal(input: WithdrawalInput): Promise<MoneyResult> {
  if (!supabase) return { ok: false, error: 'Withdrawals are temporarily unavailable. Please try again shortly.' };
  try {
    const { error } = await supabase.rpc('request_own_withdrawal', {
      p_bank_name: input.bankName,
      p_bank_code: input.bankCode,
      p_account_number: input.accountNumber,
      p_account_name: input.accountName,
      p_amount: input.amount,
    });
    if (error) {
      const known = ['Withdraw between', 'Enter a valid 10-digit', 'Choose a bank', 'Not enough balance'];
      const message = known.some((fragment) => error.message.includes(fragment))
        ? error.message
        : 'We could not start the withdrawal. Check your connection and try again.';
      return { ok: false, error: message };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: 'We could not reach Softypay securely. Check your connection and try again.' };
  }
}

export type ProfileDetailsInput = {
  firstName?: string | null;
  lastName?: string | null;
  phone?: string | null;
  gender?: string | null;
  dateOfBirth?: string | null;
  address?: string | null;
  avatarUrl?: string | null;
};

export async function updateProfileDetails(input: ProfileDetailsInput): Promise<MoneyResult> {
  if (!supabase) return { ok: false, error: 'Profile updates are temporarily unavailable. Please try again shortly.' };
  try {
    const { error } = await supabase.rpc('update_own_profile_details', {
      p_first_name: input.firstName ?? null,
      p_last_name: input.lastName ?? null,
      p_phone: input.phone ?? null,
      p_gender: input.gender ?? null,
      p_date_of_birth: input.dateOfBirth ?? null,
      p_address: input.address ?? null,
      p_avatar_url: input.avatarUrl,
    });
    if (error) return { ok: false, error: 'We could not save your details. Check your connection and try again.' };
    return { ok: true };
  } catch {
    return { ok: false, error: 'We could not reach Softypay securely. Check your connection and try again.' };
  }
}

export async function submitFeedback(message: string): Promise<MoneyResult> {
  if (!supabase) return { ok: false, error: 'Feedback is temporarily unavailable. Please try again shortly.' };
  try {
    const { error } = await supabase.from('feedback').insert({ message: message.trim() });
    if (error) return { ok: false, error: 'We could not send your feedback. Please try again.' };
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
      return transaction.method === 'withdrawal'
        ? `Withdrawal to ${transaction.counterparty_email ?? 'bank'}`
        : `To ${transaction.counterparty_name ?? 'a Softypay user'}`;
    case 'payment':
      return transaction.counterparty_name ?? 'Payment';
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
