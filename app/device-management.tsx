import { useCallback, useEffect, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, CheckCircle2, LogOut, RefreshCw, ShieldCheck, Smartphone, X } from 'lucide-react-native';
import { colors, radii } from '@/constants/theme';
import { logOut } from '@/lib/auth';
import { fetchActiveDeviceSessions, getDeviceKey, revokeDeviceSession, type DeviceSession } from '@/lib/sessions';

function formatSessionDate(value: string): string {
  return new Date(value).toLocaleString('en-NG', { dateStyle: 'medium', timeStyle: 'short' });
}

export default function DeviceManagementScreen() {
  const insets = useSafeAreaInsets();
  const [sessions, setSessions] = useState<DeviceSession[]>([]);
  const [currentKey, setCurrentKey] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [notice, setNotice] = useState('');

  const loadSessions = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    const [nextSessions, deviceKey] = await Promise.all([fetchActiveDeviceSessions(), getDeviceKey()]);
    setSessions(nextSessions);
    setCurrentKey(deviceKey);
    setLoading(false);
    setRefreshing(false);
  }, []);

  useEffect(() => {
    void loadSessions();
  }, [loadSessions]);

  const currentSession = sessions.find((session) => session.device_key === currentKey) ?? sessions[0] ?? null;
  const otherSessions = sessions.filter((session) => session.id !== currentSession?.id);
  const deviceName = Platform.OS === 'android' ? 'Android device' : Platform.OS === 'ios' ? 'iPhone or iPad' : 'Web browser';

  const handleRemoveCurrentDevice = async () => {
    await logOut();
    router.replace('/' as never);
  };

  const handleRemoveOtherDevice = async (sessionId: string) => {
    const removed = await revokeDeviceSession(sessionId);
    if (!removed) {
      setNotice('We could not remove that device. Please try again.');
      return;
    }
    setSessions((current) => current.filter((session) => session.id !== sessionId));
  };

  return (
    <View style={styles.page}>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 14 }]} showsVerticalScrollIndicator={false}>
        <View style={styles.header}><Pressable accessibilityLabel="Go back" onPress={() => router.back()} style={styles.back}><ArrowLeft color={colors.primary[600]} size={22} /></Pressable><Text style={styles.title}>Device Management</Text><Pressable accessibilityLabel="Refresh devices" disabled={refreshing} onPress={() => void loadSessions(true)} style={styles.refresh}><RefreshCw color={colors.primary[500]} size={18} /></Pressable></View>
        <Text style={styles.intro}>Review the devices that have recently accessed your account and remove any you no longer trust.</Text>
        {notice ? <Pressable onPress={() => setNotice('')} style={styles.notice}><Text style={styles.noticeText}>{notice}</Text><Text style={styles.noticeDismiss}>Dismiss</Text></Pressable> : null}

        <Text style={styles.sectionLabel}>Current device</Text>
        {loading ? <View style={styles.emptyCard}><Text style={styles.emptyBody}>Loading active sessions…</Text></View> : currentSession ? <SessionCard current session={currentSession} /> : <View style={styles.emptyCard}><Smartphone color={colors.neutral[400]} size={24} /><Text style={styles.emptyTitle}>No active session recorded</Text><Text style={styles.emptyBody}>Sign in again to start tracking this device.</Text></View>}

        <Text style={styles.sectionLabel}>Other active devices</Text>
        {!loading && otherSessions.length === 0 ? <View style={styles.emptyCard}><ShieldCheck color={colors.success[500]} size={24} /><Text style={styles.emptyTitle}>No other devices</Text><Text style={styles.emptyBody}>New sign-ins will appear here automatically.</Text></View> : otherSessions.map((session) => <SessionCard key={session.id} session={session} onRemove={() => void handleRemoveOtherDevice(session.id)} />)}

        <View style={styles.securityCard}><ShieldCheck color={colors.primary[500]} size={17} /><Text style={styles.securityCopy}>Signing out a device removes it from your active session history. The device will need the account password to sign in again.</Text></View>
        <Pressable onPress={handleRemoveCurrentDevice} style={styles.removeButton}><LogOut color={colors.error[500]} size={17} /><Text style={styles.removeText}>Sign out this device</Text></Pressable>
      </ScrollView>
    </View>
  );
}

type SessionCardProps = { session: DeviceSession; current?: boolean; onRemove?: () => void };

function SessionCard({ session, current = false, onRemove }: SessionCardProps) {
  return (
    <View style={styles.deviceCard}><View style={styles.deviceIcon}><Smartphone color={colors.primary[500]} size={24} /></View><View style={styles.deviceCopy}><Text style={styles.deviceName}>{session.device_name}</Text><Text style={styles.deviceDate}>Last active {formatSessionDate(session.last_seen_at)}</Text><Text style={styles.deviceDate}>First signed in {formatSessionDate(session.login_at)}</Text>{current ? <View style={styles.currentPill}><CheckCircle2 color={colors.success[500]} size={13} /><Text style={styles.currentText}>Current device</Text></View> : <Pressable accessibilityRole="button" onPress={onRemove} style={styles.sessionRemove}><X color={colors.error[500]} size={14} /><Text style={styles.sessionRemoveText}>Remove device</Text></Pressable>}</View></View>
  );
}

const styles = StyleSheet.create({
  page: { backgroundColor: colors.neutral[50], flex: 1 },
  content: { paddingBottom: 40, paddingHorizontal: 20 },
  header: { alignItems: 'center', flexDirection: 'row', gap: 13 },
  back: { alignItems: 'center', backgroundColor: colors.neutral[0], borderRadius: 20, height: 40, justifyContent: 'center', width: 40 },
  refresh: { alignItems: 'center', backgroundColor: colors.neutral[0], borderRadius: 20, height: 40, justifyContent: 'center', width: 40 },
  title: { color: colors.neutral[900], flex: 1, fontFamily: 'System', fontSize: 24, fontWeight: '800' },
  intro: { color: colors.neutral[500], fontFamily: 'System', fontSize: 14, lineHeight: 22, marginTop: 27 },
  notice: { alignItems: 'center', backgroundColor: colors.error[50], borderRadius: radii.md, flexDirection: 'row', gap: 10, marginTop: 16, padding: 12 },
  noticeText: { color: colors.error[700], flex: 1, fontFamily: 'System', fontSize: 11 },
  noticeDismiss: { color: colors.error[500], fontFamily: 'System', fontSize: 10, fontWeight: '800' },
  sectionLabel: { color: colors.neutral[500], fontFamily: 'System', fontSize: 11, fontWeight: '800', letterSpacing: 0.5, marginBottom: 9, marginTop: 28, textTransform: 'uppercase' },
  deviceCard: { alignItems: 'center', backgroundColor: colors.neutral[0], borderColor: colors.neutral[100], borderRadius: radii.md, borderWidth: 1, flexDirection: 'row', marginTop: 2, padding: 16 },
  deviceIcon: { alignItems: 'center', backgroundColor: colors.primary[50], borderRadius: 24, height: 48, justifyContent: 'center', width: 48 },
  deviceCopy: { flex: 1, marginLeft: 13 },
  deviceName: { color: colors.neutral[900], fontFamily: 'System', fontSize: 15, fontWeight: '800' },
  deviceDate: { color: colors.neutral[500], fontFamily: 'System', fontSize: 11, marginTop: 5 },
  currentPill: { alignItems: 'center', alignSelf: 'flex-start', backgroundColor: colors.success[50], borderRadius: radii.pill, flexDirection: 'row', gap: 5, marginTop: 9, paddingHorizontal: 9, paddingVertical: 5 },
  currentText: { color: colors.success[700], fontFamily: 'System', fontSize: 10, fontWeight: '800' },
  sessionRemove: { alignItems: 'center', alignSelf: 'flex-start', flexDirection: 'row', gap: 5, marginTop: 10, paddingVertical: 4 },
  sessionRemoveText: { color: colors.error[500], fontFamily: 'System', fontSize: 10, fontWeight: '800' },
  emptyCard: { alignItems: 'center', backgroundColor: colors.neutral[0], borderColor: colors.neutral[100], borderRadius: radii.md, borderWidth: 1, paddingHorizontal: 20, paddingVertical: 27 },
  emptyTitle: { color: colors.neutral[900], fontFamily: 'System', fontSize: 14, fontWeight: '800', marginTop: 11 },
  emptyBody: { color: colors.neutral[500], fontFamily: 'System', fontSize: 11, lineHeight: 17, marginTop: 6, textAlign: 'center' },
  securityCard: { alignItems: 'flex-start', backgroundColor: colors.primary[50], borderRadius: radii.md, flexDirection: 'row', gap: 9, marginTop: 18, padding: 13 },
  securityCopy: { color: colors.primary[700], flex: 1, fontFamily: 'System', fontSize: 11, lineHeight: 17 },
  removeButton: { alignItems: 'center', alignSelf: 'center', flexDirection: 'row', gap: 7, marginTop: 25, padding: 12 },
  removeText: { color: colors.error[500], fontFamily: 'System', fontSize: 12, fontWeight: '800' },
});
