import { useMemo } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, CheckCircle2, Smartphone, ShieldCheck, X } from 'lucide-react-native';
import { colors, radii } from '@/constants/theme';
import { logOut } from '@/lib/auth';

export default function DeviceManagementScreen() {
  const insets = useSafeAreaInsets();
  const signedInAt = useMemo(() => new Date().toLocaleString('en-NG', { dateStyle: 'short', timeStyle: 'short' }), []);
  const deviceName = Platform.OS === 'android' ? 'Android device' : Platform.OS === 'ios' ? 'iPhone or iPad' : 'Web browser';

  const handleRemoveCurrentDevice = async () => {
    await logOut();
    router.replace('/' as never);
  };

  return (
    <View style={styles.page}>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 14 }]} showsVerticalScrollIndicator={false}>
        <View style={styles.header}><Pressable accessibilityLabel="Go back" onPress={() => router.back()} style={styles.back}><ArrowLeft color={colors.neutral[900]} size={22} /></Pressable><Text style={styles.title}>Device Management</Text><View style={styles.headerSpacer} /></View>
        <Text style={styles.intro}>The following are the devices that have recently accessed your account. Remove a device if you no longer trust it.</Text>
        <View style={styles.deviceCard}><View style={styles.deviceIcon}><Smartphone color={colors.primary[500]} size={24} /></View><View style={styles.deviceCopy}><Text style={styles.deviceName}>{deviceName}</Text><Text style={styles.deviceDate}>Signed in {signedInAt}</Text><View style={styles.currentPill}><CheckCircle2 color={colors.success[500]} size={13} /><Text style={styles.currentText}>Current device</Text></View></View></View>
        <Text style={styles.sectionLabel}>Other devices</Text>
        <View style={styles.emptyCard}><ShieldCheck color={colors.success[500]} size={24} /><Text style={styles.emptyTitle}>No other devices listed</Text><Text style={styles.emptyBody}>New sign-ins will appear here when device tracking is enabled for your account.</Text></View>
        <View style={styles.securityCard}><ShieldCheck color={colors.primary[500]} size={17} /><Text style={styles.securityCopy}>Removing this device signs you out here. You will need your password and any required verification to sign in again.</Text></View>
        <Pressable onPress={handleRemoveCurrentDevice} style={styles.removeButton}><X color={colors.error[500]} size={17} /><Text style={styles.removeText}>Sign out this device</Text></Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { backgroundColor: colors.neutral[50], flex: 1 },
  content: { paddingBottom: 40, paddingHorizontal: 20 },
  header: { alignItems: 'center', flexDirection: 'row', gap: 13 },
  back: { alignItems: 'center', backgroundColor: colors.neutral[0], borderRadius: 20, height: 40, justifyContent: 'center', width: 40 },
  title: { color: colors.neutral[900], flex: 1, fontFamily: 'System', fontSize: 24, fontWeight: '800' },
  headerSpacer: { width: 40 },
  intro: { color: colors.neutral[500], fontFamily: 'System', fontSize: 14, lineHeight: 22, marginTop: 27 },
  deviceCard: { alignItems: 'center', backgroundColor: colors.neutral[0], borderColor: colors.neutral[100], borderRadius: radii.md, borderWidth: 1, flexDirection: 'row', marginTop: 24, padding: 16 },
  deviceIcon: { alignItems: 'center', backgroundColor: colors.primary[50], borderRadius: 24, height: 48, justifyContent: 'center', width: 48 },
  deviceCopy: { flex: 1, marginLeft: 13 },
  deviceName: { color: colors.neutral[900], fontFamily: 'System', fontSize: 15, fontWeight: '800' },
  deviceDate: { color: colors.neutral[500], fontFamily: 'System', fontSize: 11, marginTop: 5 },
  currentPill: { alignItems: 'center', alignSelf: 'flex-start', backgroundColor: colors.success[50], borderRadius: radii.pill, flexDirection: 'row', gap: 5, marginTop: 9, paddingHorizontal: 9, paddingVertical: 5 },
  currentText: { color: colors.success[700], fontFamily: 'System', fontSize: 10, fontWeight: '800' },
  sectionLabel: { color: colors.neutral[500], fontFamily: 'System', fontSize: 11, fontWeight: '800', letterSpacing: 0.5, marginBottom: 9, marginTop: 28, textTransform: 'uppercase' },
  emptyCard: { alignItems: 'center', backgroundColor: colors.neutral[0], borderColor: colors.neutral[100], borderRadius: radii.md, borderWidth: 1, paddingHorizontal: 20, paddingVertical: 27 },
  emptyTitle: { color: colors.neutral[900], fontFamily: 'System', fontSize: 14, fontWeight: '800', marginTop: 11 },
  emptyBody: { color: colors.neutral[500], fontFamily: 'System', fontSize: 11, lineHeight: 17, marginTop: 6, textAlign: 'center' },
  securityCard: { alignItems: 'flex-start', backgroundColor: colors.primary[50], borderRadius: radii.md, flexDirection: 'row', gap: 9, marginTop: 18, padding: 13 },
  securityCopy: { color: colors.primary[700], flex: 1, fontFamily: 'System', fontSize: 11, lineHeight: 17 },
  removeButton: { alignItems: 'center', alignSelf: 'center', flexDirection: 'row', gap: 7, marginTop: 25, padding: 12 },
  removeText: { color: colors.error[500], fontFamily: 'System', fontSize: 12, fontWeight: '800' },
});
