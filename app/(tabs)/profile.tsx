import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Bell, ChevronRight, CircleHelp, Fingerprint, HelpCircle, LockKeyhole, LogOut, Palette, Settings as SettingsIcon, ShieldCheck, Smartphone, UserRound, WalletCards } from 'lucide-react-native';
import { router } from 'expo-router';
import { colors, radii } from '@/constants/theme';
import { logOut } from '@/lib/auth';
import { fetchOwnProfile, initialsFor, type SoftypayProfile } from '@/lib/profile';
import { disableBiometricLogin, getBiometricSupport, isBiometricLoginEnabled, enableBiometricLogin, showBiometricPrompt } from '@/lib/biometric';
import { SoftPayLogo } from '@/components/SoftPayLogo';

const settingsGroups = [
  { title: 'Account', items: [{ label: 'Personal information', icon: UserRound }, { label: 'Wallet information', icon: WalletCards }, { label: 'Verification status', icon: ShieldCheck }] },
  { title: 'Support', items: [{ label: 'Help centre', icon: CircleHelp }, { label: 'FAQs & contact support', icon: HelpCircle }] },
];

void settingsGroups;

export default function ProfileScreen() {
  const [notice, setNotice] = useState('');
  const [profile, setProfile] = useState<SoftypayProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [biometricEnabled, setBiometricEnabled] = useState(false);
  const [biometricAvailable, setBiometricAvailable] = useState(false);
  const [biometricBusy, setBiometricBusy] = useState(false);
  const insets = useSafeAreaInsets();

  useEffect(() => {
    let cancelled = false;
    fetchOwnProfile().then((result) => {
      if (!cancelled) {
        setProfile(result);
        setLoading(false);
      }
    });
    getBiometricSupport().then((support) => {
      if (!cancelled) setBiometricAvailable(support.available);
    });
    isBiometricLoginEnabled().then((enabled) => {
      if (!cancelled) setBiometricEnabled(enabled);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleLogOut = async () => {
    await logOut();
    router.replace('/' as never);
  };

  const toggleBiometric = async () => {
    if (biometricBusy) return;
    setBiometricBusy(true);
    try {
      if (biometricEnabled) {
        const confirmed = await showBiometricPrompt('Confirm to turn off fingerprint login');
        if (confirmed) {
          await disableBiometricLogin();
          setBiometricEnabled(false);
          setNotice('Fingerprint login turned off.');
        }
      } else {
        const confirmed = await showBiometricPrompt('Enable Softypay fingerprint login');
        if (confirmed) {
          await enableBiometricLogin();
          setBiometricEnabled(true);
          setNotice('Fingerprint login is on. Next time you open Softypay, unlock with your fingerprint.');
        }
      }
    } finally {
      setBiometricBusy(false);
    }
  };

  const fullName = profile ? `${profile.first_name} ${profile.last_name}`.trim() : '';
  const contactLine = loading ? '…' : profile?.phone || profile?.email || 'Add your contact details';

  return (
    <View style={styles.page}>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 18 }]} showsVerticalScrollIndicator={false}>
        <View style={styles.header}><View><Text style={styles.eyebrow}>YOUR SPACE</Text><Text style={styles.title}>Profile</Text></View><SoftPayLogo size={29} showWordmark={false} /></View>
        <View style={styles.profileCard}><View style={styles.avatar}><Text style={styles.avatarText}>{initialsFor(profile?.first_name ?? '', profile?.last_name ?? '', profile?.email ?? '')}</Text><View style={styles.onlineDot} /></View><View style={styles.profileCopy}><Text style={styles.name}>{loading ? '…' : fullName || 'Softypay user'}</Text><Text style={styles.phone}>{contactLine}</Text>{profile ? <View style={styles.verified}>{profile.identity_verified ? <ShieldCheck color={colors.success[500]} size={13} /> : <UserRound color={colors.neutral[400]} size={13} />}<Text style={[styles.verifiedText, !profile.identity_verified && styles.verifiedPending]}>{profile.identity_verified ? 'Verified account' : `${profile.account_type === 'transporter' ? 'Transporter' : 'User'} · verification pending`}</Text></View> : null}</View><Pressable onPress={() => router.push('/profile-details' as never)} style={styles.edit}><UserRound color={colors.primary[500]} size={16} /></Pressable></View>
        {notice ? <Pressable onPress={() => setNotice('')} style={styles.notice}><Text style={styles.noticeText}>{notice}</Text><Text style={styles.dismiss}>Dismiss</Text></Pressable> : null}
        <View style={styles.group}><Text style={styles.groupTitle}>Security & preferences</Text><View style={styles.groupCard}>{biometricAvailable ? <View style={styles.setting}><View style={styles.settingIcon}><Fingerprint color={colors.primary[500]} size={17} /></View><View style={styles.settingCopy}><Text style={styles.settingLabel}>Fingerprint login</Text><Text style={styles.settingSub}>{biometricEnabled ? 'On · unlock Softypay with your fingerprint' : 'Off · use your password'}</Text></View><Pressable accessibilityRole="switch" accessibilityState={{ checked: biometricEnabled }} disabled={biometricBusy} onPress={toggleBiometric} style={[styles.switchTrack, biometricEnabled && styles.switchTrackOn]}><View style={[styles.switchKnob, biometricEnabled && styles.switchKnobOn]} /></Pressable></View> : <Pressable onPress={() => setNotice('Fingerprint login needs a phone with fingerprint or face unlock set up.')} style={styles.setting}><View style={styles.settingIcon}><Fingerprint color={colors.neutral[400]} size={17} /></View><Text style={styles.settingLabel}>Fingerprint login</Text><ChevronRight color={colors.neutral[400]} size={17} /></Pressable>}
          <Pressable onPress={() => router.push('/security-settings' as never)} style={styles.setting}><View style={styles.settingIcon}><LockKeyhole color={colors.primary[500]} size={17} /></View><Text style={styles.settingLabel}>Security settings</Text><ChevronRight color={colors.neutral[400]} size={17} /></Pressable>
          <Pressable onPress={() => router.push('/settings' as never)} style={styles.setting}><View style={styles.settingIcon}><SettingsIcon color={colors.primary[500]} size={17} /></View><Text style={styles.settingLabel}>All settings</Text><ChevronRight color={colors.neutral[400]} size={17} /></Pressable>
          <Pressable onPress={() => router.push('/device-management' as never)} style={styles.setting}><View style={styles.settingIcon}><Smartphone color={colors.primary[500]} size={17} /></View><Text style={styles.settingLabel}>Device management</Text><ChevronRight color={colors.neutral[400]} size={17} /></Pressable>
          <Pressable onPress={() => router.push('/themes' as never)} style={styles.setting}><View style={styles.settingIcon}><Palette color={colors.primary[500]} size={17} /></View><Text style={styles.settingLabel}>Themes</Text><ChevronRight color={colors.neutral[400]} size={17} /></Pressable>
          <Pressable onPress={() => router.push('/notifications' as never)} style={styles.setting}><View style={styles.settingIcon}><Bell color={colors.primary[500]} size={17} /></View><Text style={styles.settingLabel}>Notifications</Text><ChevronRight color={colors.neutral[400]} size={17} /></Pressable></View></View>
        <Pressable onPress={handleLogOut} style={styles.logout}><LogOut color={colors.error[500]} size={18} /><Text style={styles.logoutText}>Log out</Text></Pressable>
        <Text style={styles.version}>Softypay Mobile · v1.0.0</Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { backgroundColor: colors.neutral[50], flex: 1 },
  content: { paddingBottom: 108, paddingHorizontal: 20, paddingTop: 21 },
  header: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  eyebrow: { color: colors.primary[500], fontFamily: 'System', fontSize: 10, fontWeight: '800', letterSpacing: 1.2 },
  title: { color: colors.neutral[900], fontFamily: 'System', fontSize: 30, fontWeight: '800', letterSpacing: -1.1, marginTop: 5 },
  profileCard: { alignItems: 'center', backgroundColor: colors.neutral[0], borderColor: colors.neutral[100], borderRadius: radii.lg, borderWidth: 1, flexDirection: 'row', marginTop: 23, padding: 17 },
  avatar: { alignItems: 'center', backgroundColor: colors.primary[100], borderRadius: 29, height: 58, justifyContent: 'center', position: 'relative', width: 58 },
  avatarText: { color: colors.primary[700], fontFamily: 'System', fontSize: 16, fontWeight: '800' },
  onlineDot: { backgroundColor: colors.success[500], borderColor: colors.neutral[0], borderRadius: 6, borderWidth: 2, bottom: 0, height: 12, position: 'absolute', right: 0, width: 12 },
  profileCopy: { flex: 1, marginLeft: 13 },
  name: { color: colors.neutral[900], fontFamily: 'System', fontSize: 16, fontWeight: '800' },
  phone: { color: colors.neutral[500], fontFamily: 'System', fontSize: 11, marginTop: 5 },
  verified: { alignItems: 'center', flexDirection: 'row', gap: 4, marginTop: 7 },
  verifiedText: { color: colors.success[700], fontFamily: 'System', fontSize: 10, fontWeight: '700' },
  verifiedPending: { color: colors.neutral[500] },
  edit: { alignItems: 'center', backgroundColor: colors.primary[50], borderRadius: 17, height: 34, justifyContent: 'center', width: 34 },
  notice: { alignItems: 'center', backgroundColor: colors.primary[50], borderRadius: radii.md, flexDirection: 'row', justifyContent: 'space-between', marginTop: 15, paddingHorizontal: 13, paddingVertical: 11 },
  noticeText: { color: colors.primary[700], flex: 1, fontFamily: 'System', fontSize: 11, fontWeight: '600' },
  dismiss: { color: colors.primary[500], fontFamily: 'System', fontSize: 10, fontWeight: '800' },
  group: { marginTop: 23 },
  groupTitle: { color: colors.neutral[500], fontFamily: 'System', fontSize: 11, fontWeight: '800', letterSpacing: 0.5, marginBottom: 8, marginLeft: 3, textTransform: 'uppercase' },
  groupCard: { backgroundColor: colors.neutral[0], borderColor: colors.neutral[100], borderRadius: radii.md, borderWidth: 1, paddingHorizontal: 12 },
  setting: { alignItems: 'center', borderBottomColor: colors.neutral[100], borderBottomWidth: 1, flexDirection: 'row', minHeight: 61 },
  settingIcon: { alignItems: 'center', backgroundColor: colors.primary[50], borderRadius: 10, height: 32, justifyContent: 'center', width: 32 },
  settingLabel: { color: colors.neutral[700], flex: 1, fontFamily: 'System', fontSize: 12, fontWeight: '700', marginLeft: 11 },
  settingCopy: { flex: 1, marginLeft: 11 },
  settingSub: { color: colors.neutral[500], fontFamily: 'System', fontSize: 10, marginTop: 3 },
  switchTrack: { alignItems: 'center', backgroundColor: colors.neutral[200], borderRadius: 15, height: 30, justifyContent: 'center', width: 50 },
  switchTrackOn: { backgroundColor: colors.success[500] },
  switchKnob: { backgroundColor: colors.neutral[0], borderRadius: 12, height: 24, width: 24, transform: [{ translateX: -11 }] },
  switchKnobOn: { transform: [{ translateX: 11 }] },
  logout: { alignItems: 'center', alignSelf: 'center', flexDirection: 'row', gap: 7, marginTop: 30, padding: 10 },
  logoutText: { color: colors.error[500], fontFamily: 'System', fontSize: 13, fontWeight: '800' },
  version: { color: colors.neutral[400], fontFamily: 'System', fontSize: 10, marginTop: 6, textAlign: 'center' },
});
