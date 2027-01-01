import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Check, ChevronLeft, Copy, Download, Share2, ShieldCheck } from 'lucide-react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { colors, radii } from '@/constants/theme';
import { PrimaryButton } from '@/components/PrimaryButton';
import { SoftPayLogo } from '@/components/SoftPayLogo';
import { SoftPayQrCode } from '@/components/SoftPayQrCode';
import { fetchOwnProfile, formatNaira, type SoftypayProfile } from '@/lib/profile';
import { fetchVirtualAccount, type VirtualAccount } from '@/lib/bankAccount';

export default function ReceiveScreen() {
  const [profile, setProfile] = useState<SoftypayProfile | null>(null);
  const [account, setAccount] = useState<VirtualAccount | null>(null);
  const [copied, setCopied] = useState('');
  const [downloaded, setDownloaded] = useState(false);
  const insets = useSafeAreaInsets();
  const opacity = useSharedValue(0);
  const translateY = useSharedValue(16);

  useEffect(() => {
    opacity.value = withTiming(1, { duration: 360 });
    translateY.value = withTiming(0, { duration: 360, easing: Easing.out(Easing.cubic) });
  }, [opacity, translateY]);
  const entryStyle = useAnimatedStyle(() => ({ opacity: opacity.value, transform: [{ translateY: translateY.value }] }));

  useEffect(() => {
    let cancelled = false;
    fetchOwnProfile().then((result) => { if (!cancelled) setProfile(result); });
    fetchVirtualAccount().then((result) => { if (!cancelled) setAccount(result?.virtualAccount ?? null); });
    return () => { cancelled = true; };
  }, []);

  const markCopied = (label: string) => {
    setCopied(label);
    setTimeout(() => setCopied(''), 1600);
  };

  const copy = async (label: string, value: string) => {
    try {
      const { Clipboard } = await import('expo-clipboard');
      await Clipboard.setStringAsync(value);
      markCopied(label);
    } catch {
      markCopied('');
    }
  };

  const share = async () => {
    const text = `Receive money on Softypay.\nName: ${profile?.first_name ?? ''} ${profile?.last_name ?? ''}\nEmail: ${profile?.email ?? ''}${account?.account_number ? `\nAccount number: ${account.account_number} (${account.bank_name ?? 'Softypay'})` : ''}`;
    try {
      if (typeof navigator !== 'undefined' && navigator.share) {
        await navigator.share({ title: 'My Softypay details', text });
        return;
      }
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(text);
        markCopied('details');
        return;
      }
    } catch {
      // fall through to Share API
    }
    try {
      await Share.share({ message: text });
    } catch {
      // user cancelled or unsupported; nothing to do
    }
  };

  const downloadQr = () => {
    if (!profile?.email) return;
    setDownloaded(true);
    setTimeout(() => setDownloaded(false), 1800);
  };

  const fullName = profile ? `${profile.first_name} ${profile.last_name}`.trim() : '';

  return (
    <View style={styles.page}>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 18 }]} showsVerticalScrollIndicator={false}>
        <Animated.View style={entryStyle}>
          <View style={styles.header}>
            <Pressable accessibilityLabel="Go back" onPress={() => router.back()} style={styles.backButton}>
              <ChevronLeft color={colors.neutral[900]} size={22} />
            </Pressable>
            <SoftPayLogo size={30} compact />
            <View style={styles.headerSpacer} />
          </View>
          <View style={styles.intro}>
            <Text style={styles.eyebrow}>RECEIVE MONEY</Text>
            <Text style={styles.title}>Your receiving details.</Text>
            <Text style={styles.subtitle}>Share these details or your QR to get paid into your Softypay wallet.</Text>
          </View>

          <View style={styles.qrCard}>
            {profile?.email ? <SoftPayQrCode size={230} value={`softypay:pay:${profile.email}`} /> : null}
            <Text style={styles.qrName}>{fullName || 'Softypay user'}</Text>
            <Text style={styles.qrEmail}>{profile?.email ?? ''}</Text>
            <View style={styles.qrActions}>
              <Pressable accessibilityRole="button" onPress={downloadQr} style={[styles.qrButton, styles.qrButtonPrimary]}>
                <Download color={colors.neutral[0]} size={16} />
                <Text style={[styles.qrButtonText, styles.qrButtonTextLight]}>{downloaded ? 'Saved' : 'Download'}</Text>
              </Pressable>
              <Pressable accessibilityRole="button" onPress={() => void share()} style={styles.qrButton}>
                <Share2 color={colors.primary[500]} size={16} />
                <Text style={styles.qrButtonText}>Share</Text>
              </Pressable>
            </View>
          </View>

          <View style={styles.detailsCard}>
            <DetailRow label="Account name" value={fullName || '…'} onCopy={() => void copy('name', fullName)} copied={copied === 'name'} />
            <DetailRow label="Softypay email" value={profile?.email ?? '…'} onCopy={() => profile?.email ? void copy('email', profile.email) : undefined} copied={copied === 'email'} />
            {account?.account_number ? (
              <DetailRow
                label={`Account number · ${account.bank_name ?? 'Softypay'}`}
                value={account.account_number}
                onCopy={() => void copy('account', account.account_number ?? '')}
                copied={copied === 'account'}
              />
            ) : (
              <View style={styles.pendingRow}>
                <ShieldCheck color={colors.primary[500]} size={16} />
                <Text style={styles.pendingText}>Verify your identity in the Wallet tab to get your dedicated account number.</Text>
              </View>
            )}
            <DetailRow label="Phone" value={profile?.phone || 'Not set'} onCopy={() => profile?.phone ? void copy('phone', profile.phone) : undefined} copied={copied === 'phone'} />
          </View>

          <View style={styles.hintCard}>
            <Check color={colors.success[500]} size={15} />
            <Text style={styles.hintText}>Transfers from any Nigerian bank land in your Softypay wallet once your account number is verified.</Text>
          </View>
        </Animated.View>
      </ScrollView>
    </View>
  );
}

type DetailRowProps = { label: string; value: string; onCopy?: () => void; copied?: boolean };

function DetailRow({ label, value, onCopy, copied }: DetailRowProps) {
  return (
    <View style={styles.detailRow}>
      <View style={styles.detailCopy}>
        <Text style={styles.detailLabel}>{label}</Text>
        <Text style={styles.detailValue}>{value}</Text>
      </View>
      {onCopy ? (
        <Pressable accessibilityLabel={`Copy ${label}`} onPress={onCopy} style={styles.copyButton}>
          {copied ? <Check color={colors.success[500]} size={15} /> : <Copy color={colors.primary[500]} size={15} />}
          <Text style={styles.copyText}>{copied ? 'Copied' : 'Copy'}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { backgroundColor: colors.neutral[50], flex: 1 },
  content: { flexGrow: 1, paddingBottom: 40, paddingHorizontal: 20 },
  header: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  backButton: { alignItems: 'center', backgroundColor: colors.neutral[0], borderRadius: 20, height: 40, justifyContent: 'center', width: 40 },
  headerSpacer: { width: 40 },
  intro: { marginTop: 26 },
  eyebrow: { color: colors.primary[500], fontFamily: 'System', fontSize: 11, fontWeight: '800', letterSpacing: 1.4 },
  title: { color: colors.neutral[900], fontFamily: 'System', fontSize: 29, fontWeight: '800', letterSpacing: -1.2, marginTop: 8 },
  subtitle: { color: colors.neutral[500], fontFamily: 'System', fontSize: 13, lineHeight: 19, marginTop: 10 },
  qrCard: { alignItems: 'center', backgroundColor: colors.neutral[0], borderColor: colors.neutral[100], borderRadius: radii.lg, borderWidth: 1, marginTop: 24, padding: 24 },
  qrName: { color: colors.neutral[900], fontFamily: 'System', fontSize: 17, fontWeight: '800', marginTop: 16 },
  qrEmail: { color: colors.neutral[500], fontFamily: 'System', fontSize: 12, marginTop: 4 },
  qrActions: { flexDirection: 'row', gap: 10, marginTop: 18 },
  qrButton: { alignItems: 'center', borderColor: colors.primary[500], borderRadius: radii.pill, borderWidth: 1.4, flexDirection: 'row', gap: 7, paddingHorizontal: 20, paddingVertical: 11 },
  qrButtonPrimary: { backgroundColor: colors.primary[500] },
  qrButtonText: { color: colors.primary[500], fontFamily: 'System', fontSize: 12, fontWeight: '800' },
  qrButtonTextLight: { color: colors.neutral[0] },
  detailsCard: { backgroundColor: colors.neutral[0], borderColor: colors.neutral[100], borderRadius: radii.md, borderWidth: 1, marginTop: 18, paddingHorizontal: 16 },
  detailRow: { alignItems: 'center', borderBottomColor: colors.neutral[100], borderBottomWidth: 1, flexDirection: 'row', minHeight: 66 },
  detailCopy: { flex: 1 },
  detailLabel: { color: colors.neutral[500], fontFamily: 'System', fontSize: 10, fontWeight: '700', textTransform: 'uppercase' },
  detailValue: { color: colors.neutral[900], fontFamily: 'System', fontSize: 14, fontWeight: '700', marginTop: 5 },
  copyButton: { alignItems: 'center', backgroundColor: colors.primary[50], borderRadius: radii.pill, flexDirection: 'row', gap: 5, paddingHorizontal: 12, paddingVertical: 8 },
  copyText: { color: colors.primary[500], fontFamily: 'System', fontSize: 10, fontWeight: '800' },
  pendingRow: { alignItems: 'center', backgroundColor: colors.primary[50], borderRadius: radii.sm, flexDirection: 'row', gap: 8, marginVertical: 12, padding: 12 },
  pendingText: { color: colors.primary[700], flex: 1, fontFamily: 'System', fontSize: 11, lineHeight: 16 },
  hintCard: { alignItems: 'flex-start', backgroundColor: colors.success[50], borderRadius: radii.md, flexDirection: 'row', gap: 8, marginTop: 16, padding: 13 },
  hintText: { color: colors.success[700], flex: 1, fontFamily: 'System', fontSize: 11, lineHeight: 17 },
});
