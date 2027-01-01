import { supabase } from './supabase';

export type NotificationRow = {
  id: string;
  kind: 'transaction' | 'security';
  title: string;
  body: string;
  reference: string | null;
  read: boolean;
  created_at: string;
};

export async function fetchNotifications(limit = 40): Promise<NotificationRow[] | null> {
  if (!supabase) return null;
  try {
    const { data, error } = await supabase
      .from('notifications')
      .select('id, kind, title, body, reference, read, created_at')
      .order('created_at', { ascending: false })
      .limit(limit);
    if (error) return null;
    return data ?? [];
  } catch {
    return null;
  }
}

export async function fetchUnreadCount(): Promise<number> {
  if (!supabase) return 0;
  try {
    const { count, error } = await supabase
      .from('notifications')
      .select('id', { count: 'exact', head: true })
      .eq('read', false);
    if (error) return 0;
    return count ?? 0;
  } catch {
    return 0;
  }
}

export async function markNotificationsRead(ids: string[]): Promise<boolean> {
  if (!supabase || ids.length === 0) return true;
  try {
    const { error } = await supabase.from('notifications').update({ read: true }).in('id', ids);
    return !error;
  } catch {
    return false;
  }
}

export function notificationTime(iso: string): string {
  const date = new Date(iso);
  const today = new Date();
  const time = date.toLocaleTimeString('en-NG', { hour: '2-digit', minute: '2-digit' });
  if (date.toDateString() === today.toDateString()) return `Today ${time}`;
  const yesterday = new Date(today.getTime() - 86400000);
  if (date.toDateString() === yesterday.toDateString()) return `Yesterday ${time}`;
  return `${date.toLocaleDateString('en-NG', { day: 'numeric', month: 'short' })} ${time}`;
}
