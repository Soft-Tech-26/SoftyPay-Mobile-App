import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, ChevronRight, Clock, Fingerprint, KeyRound, LockKeyhole, ShieldCheck } from 'lucide-react-native';
import { colors, radii } from '@/constants/theme';
import { readAppSettings, saveAppSettings } from '@/lib/preferences';

const autoLogoutOptions = [
  { value: 0, label: 'Never' },
  { value: 5, label: 'After 5 minutes' },
  { value: 15, label: 'After 15 minutes' },
  { value: 60, label: 'After 1 hour' },
];

export default function SecuritySettingsScreen() {
  const [autoLogout, setAutoLogout] = useState<number | null>(null);
  const [fingerprintPayment, setFingerprintPayment] = useState(false);
  const [notice, setNotice] = useState('');
  const insets = useSafeAreaInsets();

  useEffect(() => {
    void readAppSettings().then((settings) => {
      setAutoLogout(settings.autoLogoutMinutes);
      setFingerprintPayment(settings.fingerprintPayment);
    });
  }, []);

  const persist = async (patch: { autoLogoutMinutes?: number | null; fingerprintPayment?: boolean }) => {
    const settings = await readAppSettings();
    await saveAppSettings({ ...settings, ...patch });
  };

  return (
    <View style={styles.page}>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 14 }]} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Pressable accessibilityLabel="Go back" onPress={() => router.back()} style={styles.back}><ArrowLeft color={colors.primary[600]} size={21} /></Pressable>
          <Text style={styles.title}>Security settings</Text>
        </View>

        <View style={styles.hero}>
          <ShieldCheck color={colors.success[500]} size={22} />
          <View style={styles.heroCopy}>
            <Text style={styles.heroTitle}>Your money is protected</Text>
            <Text style={styles.heroBody}>Change your password, set how fast Softypay locks itself, and decide when your fingerprint is used.</Text>
          </View>
        </View>

        <View style={styles.group}>
          <Text style={styles.groupTitle}>Password</Text>
          <View style={styles.card}>
            <Pressable onPress={() => router.push('/reset-password' as never)} style={styles.row}>
              <View style={styles.icon}><KeyRound color={colors.primary[500]} size={17} /></View>
              <View style={styles.rowCopy}><Text style={styles.rowTitle}>Change password</Text><Text style={styles.rowSub}>Use a strong password you have not used elsewhere</Text></View>
              <ChevronRight color={colors.neutral[400]} size={17} />
            </Pressable>
            <Pressable onPress={() => router.push('/forgot-password' as never)} style={styles.row}>
              <View style={styles.icon}><LockKeyhole color={colors.primary[500]} size={17} /></View>
              <View style={styles.rowCopy}><Text style={styles.rowTitle}>Forgot password</Text><Text style={styles.rowSub}>Reset it with an email link if you are locked out</Text></View>
              <ChevronRight color={colors.neutral[400]} size={17} />
            </Pressable>
          </View>
        </View>

        <View style={styles.group}>
          <Text style={styles.groupTitle}>Auto logout</Text>
          <View style={styles.card}>
            <View style={styles.autoRow}>
              <Clock color={colors.primary[500]} size={17} />
              <Text style={styles.autoLabel}>{autoLogout === null ? 'Not set' : autoLogout === 0 ? 'Never lock automatically' : `Locks after ${autoLogout} min of inactivity`}</Text>
            </View>
            <View style={styles.chips}>
              {autoLogoutOptions.map((option) => {
                const active = autoLogout === option.value;
                return (
                  <Pressable key={option.value} onPress={() => { setAutoLogout(option.value); void persist({ autoLogoutMinutes: option.value }); setNotice(option.value === 0 ? 'Auto logout turned off.' : `Softypay will lock after ${option.value} minutes of inactivity.`); }} style={[styles.chip, active && styles.chipActive]}>
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>{option.label}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </View>

        <View style={styles.group}>
          <Text style={styles.groupTitle}>Fingerprint</Text>
          <View style={styles.card}>
            <Pressable onPress={() => { const next = !fingerprintPayment; setFingerprintPayment(next); void persist({ fingerprintPayment: next }); setNotice(next ? 'Fingerprint confirmation on for payments.' : 'Fingerprint confirmation off for payments.'); }} style={styles.row}>
              <View style={styles.icon}><Fingerprint color={fingerprintPayment ? colors.success[500] : colors.primary[500]} size={17} /></View>
              <View style={styles.rowCopy}><Text style={styles.rowTitle}>Fingerprint for payments</Text><Text style={styles.rowSub}>Confirm payments with your fingerprint</Text></View>
              <View style={[styles.track, fingerprintPayment && styles.trackOn]}><View style={[styles.knob, fingerprintPayment && styles.knobOn]} /></View>
            </Pressable>
          </View>
        </View>

        {notice ? <Pressable onPress={() => setNotice('')} style={styles.notice}><Text style={styles.noticeText}>{notice}</Text><Text style={styles.dismiss}>Dismiss</Text></Pressable> : null}
        <View style={{ height: 30 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { backgroundColor: colors.neutral[50], flex: 1 },
  content: { paddingHorizontal: 20, paddingBottom: 40 },
  header: { alignItems: 'center', flexDirection: 'row', gap: 14 },
  back: { alignItems: 'center', height: 40, justifyContent: 'center', width: 26 },
  title: { color: colors.neutral[900], fontFamily: 'System', fontSize: 25, fontWeight: '500' },
  hero: { alignItems: 'center', backgroundColor: colors.success[50], borderRadius: radii.md, flexDirection: 'row', gap: 11, marginTop: 22, padding: 14 },
  heroCopy: { flex: 1 },
  heroTitle: { color: colors.success[700], fontFamily: 'System', fontSize: 13, fontWeight: '800' },
  heroBody: { color: colors.success[700], fontFamily: 'System', fontSize: 11, lineHeight: 16, marginTop: 4 },
  group: { marginTop: 22 },
  groupTitle: { color: colors.neutral[500], fontFamily: 'System', fontSize: 11, fontWeight: '800', letterSpacing: 0.5, marginBottom: 8, marginLeft: 3, textTransform: 'uppercase' },
  card: { backgroundColor: colors.neutral[0], borderColor: colors.neutral[100], borderRadius: radii.md, borderWidth: 1, paddingHorizontal: 13 },
  row: { alignItems: 'center', borderBottomColor: colors.neutral[100], borderBottomWidth: 1, flexDirection: 'row', minHeight: 66, paddingVertical: 11 },
  icon: { alignItems: 'center', backgroundColor: colors.primary[50], borderRadius: 10, height: 32, justifyContent: 'center', width: 32 },
  rowCopy: { flex: 1, marginLeft: 11 },
  rowTitle: { color: colors.neutral[900], fontFamily: 'System', fontSize: 12, fontWeight: '800' },
  rowSub: { color: colors.neutral[500], fontFamily: 'System', fontSize: 10, lineHeight: 15, marginTop: 3 },
  autoRow: { alignItems: 'center', flexDirection: 'row', gap: 8, paddingTop: 14 },
  autoLabel: { color: colors.neutral[700], flex: 1, fontFamily: 'System', fontSize: 12, fontWeight: '700' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingVertical: 13 },
  chip: { borderColor: colors.neutral[200], borderRadius: radii.pill, borderWidth: 1.2, paddingHorizontal: 13, paddingVertical: 8 },
  chipActive: { backgroundColor: colors.primary[500], borderColor: colors.primary[500] },
  chipText: { color: colors.neutral[700], fontFamily: 'System', fontSize: 11, fontWeight: '700' },
  chipTextActive: { color: colors.neutral[0] },
  track: { alignItems: 'center', backgroundColor: colors.neutral[200], borderRadius: 15, height: 30, justifyContent: 'center', width: 50 },
  trackOn: { backgroundColor: colors.success[500] },
  knob: { backgroundColor: colors.neutral[0], borderRadius: 12, height: 24, width: 24, transform: [{ translateX: -11 }] },
  knobOn: { transform: [{ translateX: 11 }] },
  notice: { alignItems: 'center', backgroundColor: colors.primary[50], borderRadius: radii.md, flexDirection: 'row', justifyContent: 'space-between', marginTop: 18, paddingHorizontal: 13, paddingVertical: 11 },
  noticeText: { color: colors.primary[700], flex: 1, fontFamily: 'System', fontSize: 11, fontWeight: '600', paddingRight: 8 },
  dismiss: { color: colors.primary[500], fontFamily: 'System', fontSize: 10, fontWeight: '800' },
});
