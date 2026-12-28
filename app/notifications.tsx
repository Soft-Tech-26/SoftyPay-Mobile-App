import { useEffect, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, Bell, ChevronRight, CircleAlert } from 'lucide-react-native';
import { colors, radii } from '@/constants/theme';
import { readNotificationPreferences, saveNotificationPreferences, type NotificationPreferences } from '@/lib/preferences';

export default function NotificationsScreen() {
  const [preferences, setPreferences] = useState<NotificationPreferences>({ payments: true, messages: true });
  const [systemEnabled, setSystemEnabled] = useState(false);
  const insets = useSafeAreaInsets();

  useEffect(() => { void readNotificationPreferences().then(setPreferences); }, []);

  const toggle = async (key: keyof NotificationPreferences) => {
    const next = { ...preferences, [key]: !preferences[key] };
    setPreferences(next);
    await saveNotificationPreferences(next);
  };

  return (
    <View style={styles.page}>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 14 }]}>
        <View style={styles.header}><Pressable accessibilityLabel="Go back" onPress={() => router.back()} style={styles.back}><ArrowLeft color={colors.primary[900]} size={21} /></Pressable><Text style={styles.title}>Notification Settings</Text></View>
        <Text style={styles.intro}>Turn on system notifications to stay up-to-date on important notifications</Text>
        <Pressable onPress={() => void Linking.openSettings()} style={styles.systemRow}><View><Text style={styles.systemTitle}>System Notifications</Text></View><View style={styles.enableRow}><Text style={styles.enableText}>{systemEnabled ? 'Enabled' : 'Enable'}</Text><View style={[styles.dot, systemEnabled && styles.dotOn]} /><ChevronRight color={colors.neutral[500]} size={20} /></View></Pressable>
        <Text style={styles.sectionLabel}>Select your notification preferences</Text>
        <View style={styles.preferenceCard}><PreferenceRow label="Payments" description="Transactions related" enabled={preferences.payments} onPress={() => void toggle('payments')} /><View style={styles.divider} /><PreferenceRow label="Messages" description="Such as coupon expiration reminders, etc." enabled={preferences.messages} onPress={() => void toggle('messages')} /></View>
        <View style={styles.note}><CircleAlert color={colors.primary[500]} size={16} /><Text style={styles.noteText}>System permission controls whether alerts can appear. These switches control which Softypay updates you receive.</Text></View>
      </ScrollView>
    </View>
  );
}

type PreferenceRowProps = { label: string; description: string; enabled: boolean; onPress: () => void };
function PreferenceRow({ label, description, enabled, onPress }: PreferenceRowProps) {
  return <Pressable accessibilityRole="switch" accessibilityState={{ checked: enabled }} onPress={onPress} style={styles.preferenceRow}><View style={styles.preferenceCopy}><Text style={styles.preferenceTitle}>{label}</Text><Text style={styles.preferenceDescription}>{description}</Text></View><View style={[styles.switch, enabled && styles.switchOn]}><View style={[styles.knob, enabled && styles.knobOn]} /></View></Pressable>;
}

const styles = StyleSheet.create({
  page: { backgroundColor: '#F8F8FC', flex: 1 },
  content: { paddingBottom: 40, paddingHorizontal: 30 },
  header: { alignItems: 'center', flexDirection: 'row', gap: 14 },
  back: { alignItems: 'center', height: 40, justifyContent: 'center', width: 26 },
  title: { color: colors.primary[900], fontFamily: 'System', fontSize: 25, fontWeight: '500' },
  intro: { color: colors.neutral[500], fontFamily: 'System', fontSize: 16, lineHeight: 24, marginTop: 41 },
  systemRow: { alignItems: 'center', backgroundColor: colors.neutral[0], borderRadius: radii.lg, flexDirection: 'row', justifyContent: 'space-between', marginTop: 36, minHeight: 82, paddingHorizontal: 27 },
  systemTitle: { color: colors.primary[900], fontFamily: 'System', fontSize: 16 },
  enableRow: { alignItems: 'center', flexDirection: 'row', gap: 8 },
  enableText: { color: colors.neutral[500], fontFamily: 'System', fontSize: 15 },
  dot: { backgroundColor: colors.error[500], borderRadius: 8, height: 16, width: 16 },
  dotOn: { backgroundColor: colors.success[500] },
  sectionLabel: { color: colors.neutral[500], fontFamily: 'System', fontSize: 16, marginTop: 20 },
  preferenceCard: { backgroundColor: colors.neutral[0], borderRadius: radii.lg, marginTop: 31, paddingHorizontal: 27 },
  preferenceRow: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', minHeight: 103 },
  preferenceCopy: { flex: 1 },
  preferenceTitle: { color: colors.primary[900], fontFamily: 'System', fontSize: 16 },
  preferenceDescription: { color: colors.neutral[500], fontFamily: 'System', fontSize: 15, marginTop: 7 },
  divider: { backgroundColor: colors.neutral[100], height: 1 },
  switch: { backgroundColor: colors.neutral[300], borderRadius: 18, height: 36, justifyContent: 'center', paddingHorizontal: 4, width: 70 },
  switchOn: { backgroundColor: '#B9F1DF' },
  knob: { backgroundColor: colors.neutral[0], borderRadius: 14, height: 28, width: 28 },
  knobOn: { alignSelf: 'flex-end' },
  note: { alignItems: 'flex-start', backgroundColor: colors.primary[50], borderRadius: radii.md, flexDirection: 'row', gap: 8, marginTop: 20, padding: 13 },
  noteText: { color: colors.primary[700], flex: 1, fontFamily: 'System', fontSize: 11, lineHeight: 17 },
});
