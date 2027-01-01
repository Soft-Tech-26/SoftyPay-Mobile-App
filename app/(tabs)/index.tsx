import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { ArrowDownLeft, ArrowUpRight, Bell, Copy, Eye, EyeOff, Plus, QrCode, ScanLine, Send, ShieldCheck, Sparkles, Tv, Zap, Phone, Globe, ArrowDownToLine } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { colors, radii } from '@/constants/theme';
import { fetchOwnProfile, fetchOwnWallet, formatNaira, greetingFor, initialsFor, type SoftypayProfile, type SoftypayWallet } from '@/lib/profile';
import { fetchRecentTransactions, formatTransactionTime, transactionSubtitle, transactionTitle, type TransactionRow } from '@/lib/money';
import { getSignedInUserId, hasUserDeclinedBiometrics, canUnlockWithBiometrics } from '@/lib/biometric';
import { readLastAccount, saveLastAccount } from '@/lib/lastAccount';
import { fetchUnreadCount } from '@/lib/notifications';
import { SoftPayLogo } from '@/components/SoftPayLogo';
import { SoftPayQrCode } from '@/components/SoftPayQrCode';
import { QrDetailModal } from '@/components/QrDetailModal';
import { BiometricPromptCard } from '@/components/BiometricPromptCard';

export default function HomeScreen() {
  const [balanceVisible, setBalanceVisible] = useState(true);
  const [qrOpen, setQrOpen] = useState(false);
  const [notice, setNotice] = useState('');
  const [profile, setProfile] = useState<SoftypayProfile | null>(null);
  const [wallet, setWallet] = useState<SoftypayWallet | null>(null);
  const [transactions, setTransactions] = useState<TransactionRow[] | null>(null);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(true);
  const [biometricUserId, setBiometricUserId] = useState<string | null>(null);
  const insets = useSafeAreaInsets();
  const entrance = useSharedValue(22);
  const opacity = useSharedValue(0);

  useEffect(() => {
    entrance.value = withDelay(80, withTiming(0, { duration: 550, easing: Easing.out(Easing.cubic) }));
    opacity.value = withDelay(80, withTiming(1, { duration: 550 }));
  }, [entrance, opacity]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [profileResult, walletResult, transactionsResult] = await Promise.all([
        fetchOwnProfile(),
        fetchOwnWallet(),
        fetchRecentTransactions(5),
      ]);
      if (cancelled) return;
      setProfile(profileResult);
      setWallet(walletResult);
      setTransactions(transactionsResult);
      setLoading(false);
      void fetchUnreadCount().then((count) => { if (!cancelled) setUnread(count); });
      if (!profileResult) return;
      const declined = await hasUserDeclinedBiometrics(profileResult.id);
      const alreadyEnabled = await canUnlockWithBiometrics(profileResult.id);
      if (!cancelled && !declined && !alreadyEnabled) setBiometricUserId(profileResult.id);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const entranceStyle = useAnimatedStyle(() => ({ opacity: opacity.value, transform: [{ translateY: entrance.value }] }));

  const handleAction = (action: string) => {
    if (action === 'scan') {
      router.push('/(tabs)/scan' as never);
      return;
    }
    if (action === 'send') {
      router.push('/send-money' as never);
      return;
    }
    if (action === 'plus') {
      router.push('/fund-wallet' as never);
      return;
    }
    if (action === 'receive') {
      router.push('/receive' as never);
      return;
    }
    if (action === 'airtime' || action === 'data') {
      router.push({ pathname: '/bills' as never, params: { kind: action } } as never);
      return;
    }
    if (action === 'tv' || action === 'electricity') {
      router.push({ pathname: '/bills' as never, params: { kind: action } } as never);
      return;
    }
    setNotice('Your payment details are ready to share.');
  };

  const firstName = profile?.first_name?.trim() || 'there';
  const initials = initialsFor(profile?.first_name ?? '', profile?.last_name ?? '', profile?.email ?? '');
  const balance = wallet ? wallet.balance : 0;

  return (
    <View style={styles.page}>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 18 }]} showsVerticalScrollIndicator={false}>
        <Animated.View style={entranceStyle}>
          <View style={styles.header}>
            <View style={styles.profileHeader}>
              <View style={styles.avatar}><Text style={styles.avatarText}>{initials}</Text><View style={styles.onlineDot} /></View>
              <View><Text style={styles.greeting}>{greetingFor()}</Text><Text style={styles.name}>{loading ? '…' : `${firstName}${profile?.last_name ? ` ${profile.last_name}` : ''}`}</Text></View>
            </View>
            <Pressable accessibilityLabel="Notifications" onPress={() => router.push('/(tabs)/activity' as never)} style={styles.iconButton}><Bell color={colors.primary[600]} size={20} />{unread > 0 ? <View style={styles.badge}><Text style={styles.badgeText}>{unread > 9 ? '9+' : unread}</Text></View> : null}</Pressable>
          </View>
          {profile?.identity_verified ? (
            <View style={styles.verifiedRow}><ShieldCheck color={colors.success[500]} size={14} /><Text style={styles.verifiedText}>Identity verified</Text></View>
          ) : null}

          <LinearGradient colors={[colors.primary[700], colors.primary[500], colors.secondary[500]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.balanceCard}>
            <View style={styles.balanceGlow} />
            <View style={styles.balanceTop}><Text style={styles.balanceLabel}>Available balance</Text><Pressable accessibilityLabel={balanceVisible ? 'Hide balance' : 'Show balance'} onPress={() => setBalanceVisible((value) => !value)} style={styles.eyeButton}>{balanceVisible ? <Eye color="rgba(255,255,255,0.9)" size={19} /> : <EyeOff color="rgba(255,255,255,0.9)" size={19} />}</Pressable></View>
            <Text style={styles.balance}>{balanceVisible ? formatNaira(balance) : '₦ •••••••'}</Text>
            <View style={styles.balanceBottom}><View><Text style={styles.cardMetaLabel}>Softypay Wallet</Text><Text style={styles.cardMetaValue}>NGN</Text></View><SoftPayLogo size={35} showWordmark={false} /></View>
          </LinearGradient>

          <View style={styles.actionRow}>
            <Pressable onPress={() => handleAction('scan')} style={({ pressed }) => [styles.action, pressed && styles.pressed]}><ScanLine color={colors.primary[500]} size={20} /><Text style={styles.actionLabel}>Scan & Pay</Text></Pressable>
            <Pressable onPress={() => handleAction('send')} style={({ pressed }) => [styles.action, pressed && styles.pressed]}><Send color={colors.primary[500]} size={20} /><Text style={styles.actionLabel}>Send Money</Text></Pressable>
            <Pressable onPress={() => handleAction('receive')} style={({ pressed }) => [styles.action, pressed && styles.pressed]}><ArrowDownToLine color={colors.primary[500]} size={20} /><Text style={styles.actionLabel}>Receive</Text></Pressable>
            <Pressable onPress={() => handleAction('plus')} style={({ pressed }) => [styles.action, pressed && styles.pressed]}><Plus color={colors.primary[500]} size={20} /><Text style={styles.actionLabel}>Add Money</Text></Pressable>
          </View>
          <View style={styles.actionRow}>
            <Pressable onPress={() => handleAction('airtime')} style={({ pressed }) => [styles.action, pressed && styles.pressed]}><Phone color={colors.primary[500]} size={20} /><Text style={styles.actionLabel}>Airtime</Text></Pressable>
            <Pressable onPress={() => handleAction('data')} style={({ pressed }) => [styles.action, pressed && styles.pressed]}><Globe color={colors.primary[500]} size={20} /><Text style={styles.actionLabel}>Data</Text></Pressable>
            <Pressable onPress={() => handleAction('tv')} style={({ pressed }) => [styles.action, pressed && styles.pressed]}><Tv color={colors.primary[500]} size={20} /><Text style={styles.actionLabel}>TV</Text></Pressable>
            <Pressable onPress={() => handleAction('electricity')} style={({ pressed }) => [styles.action, pressed && styles.pressed]}><Zap color={colors.primary[500]} size={20} /><Text style={styles.actionLabel}>Electricity</Text></Pressable>
          </View>
          {notice ? <Pressable onPress={() => setNotice('')} style={styles.notice}><Sparkles color={colors.primary[500]} size={16} /><Text style={styles.noticeText}>{notice}</Text><Text style={styles.dismiss}>Dismiss</Text></Pressable> : null}

          <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>Your personal QR</Text><Pressable onPress={() => router.push('/(tabs)/scan' as never)}><Text style={styles.viewLink}>View QR</Text></Pressable></View>
          <Pressable onPress={() => profile?.email ? setQrOpen(true) : setNotice('Your QR is ready once your profile loads.')} style={({ pressed }) => [styles.qrCard, pressed && styles.pressed]}>
            <View style={styles.qrPreview}>{profile?.email ? <SoftPayQrCode size={64} value={`softypay:pay:${profile.email}`} /> : <QrCode color={colors.primary[500]} size={52} strokeWidth={1.8} />}</View><View style={styles.qrCopy}><Text style={styles.qrTitle}>Get paid instantly</Text><Text style={styles.qrSubtitle}>Tap to view your full QR code, download or share it.</Text></View></Pressable>

          <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>Recent activity</Text><Pressable onPress={() => router.push('/(tabs)/activity' as never)}><Text style={styles.viewLink}>See all</Text></Pressable></View>
          <View style={styles.activityCard}>
            {transactions === null ? (
              <Text style={styles.activityEmpty}>Your recent payments and transfers will appear here.</Text>
            ) : transactions.length === 0 ? (
              <Text style={styles.activityEmpty}>No transactions yet. Fund your wallet to get started.</Text>
            ) : (
              transactions.map((transaction) => <HomeTransactionRow key={transaction.id} transaction={transaction} />)
            )}
          </View>

          <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>Getting started</Text></View>
          <View style={styles.startCard}>
            <View style={styles.startRow}>
              <View style={styles.startIconBlue}><QrCode color={colors.primary[500]} size={16} /></View>
              <View style={styles.startCopy}>
                <Text style={styles.startTitle}>Get your bank account</Text>
                <Text style={styles.startBody}>Verify your identity in Wallet to receive transfers into your Softypay wallet.</Text>
              </View>
            </View>
            <View style={styles.startRow}>
              <View style={styles.startIconGreen}><Send color={colors.success[500]} size={16} /></View>
              <View style={styles.startCopy}>
                <Text style={styles.startTitle}>Send your first payment</Text>
                <Text style={styles.startBody}>Scan a Softypay QR or share your details to get paid.</Text>
              </View>
            </View>
          </View>

          <Pressable onPress={() => router.push('/(tabs)/activity' as never)} style={[styles.activityLink, transactions && transactions.length > 0 && { display: 'none' }]}>
            <Text style={styles.activityLinkText}>See your money trail</Text>
          </Pressable>
        </Animated.View>
      </ScrollView>
      {profile?.email ? (
        <QrDetailModal open={qrOpen} email={profile.email} name={`${firstName}${profile?.last_name ? ` ${profile.last_name}` : ''}`} onClose={() => setQrOpen(false)} />
      ) : null}
      {biometricUserId ? (
        <BiometricPromptCard
          userId={biometricUserId}
          onFinished={(outcome) => {
            setBiometricUserId(null);
            if (outcome === 'enabled') {
              void (async () => {
                const remembered = await readLastAccount();
                if (remembered?.userId === biometricUserId && !remembered.fingerprintEnabled) {
                  await saveLastAccount({ ...remembered, fingerprintEnabled: true });
                }
              })();
            }
          }}
        />
      ) : null}
    </View>
  );
}

type HomeTransactionRowProps = { transaction: TransactionRow };

function HomeTransactionRow({ transaction }: HomeTransactionRowProps) {
  const incoming = transaction.type === 'funding' || transaction.type === 'transfer_in';
  return (
    <View style={styles.txRow}>
      <View style={[styles.txIcon, incoming ? styles.txIconIn : styles.txIconOut]}>
        {incoming ? <ArrowDownLeft color={colors.success[500]} size={17} /> : <ArrowUpRight color={colors.primary[500]} size={17} />}
      </View>
      <View style={styles.txCopy}>
        <Text style={styles.txTitle}>{transactionTitle(transaction)}</Text>
        <Text style={styles.txSub}>{formatTransactionTime(transaction.created_at)}</Text>
      </View>
      <Text style={[styles.txAmount, incoming ? styles.txAmountIn : styles.txAmountOut]}>
        {incoming ? '+' : '-'}{formatNaira(transaction.amount)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { backgroundColor: colors.neutral[50], flex: 1 },
  content: { paddingBottom: 108, paddingHorizontal: 20, paddingTop: 18 },
  header: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  profileHeader: { alignItems: 'center', flexDirection: 'row', gap: 11 },
  avatar: { alignItems: 'center', backgroundColor: colors.primary[100], borderColor: colors.neutral[0], borderRadius: 23, borderWidth: 2, height: 46, justifyContent: 'center', position: 'relative', width: 46 },
  avatarText: { color: colors.primary[700], fontFamily: 'System', fontSize: 13, fontWeight: '800' },
  onlineDot: { backgroundColor: colors.success[500], borderColor: colors.neutral[50], borderRadius: 5, borderWidth: 2, bottom: -1, height: 11, position: 'absolute', right: -1, width: 11 },
  greeting: { color: colors.neutral[500], fontFamily: 'System', fontSize: 12 },
  name: { color: colors.neutral[900], fontFamily: 'System', fontSize: 16, fontWeight: '800', marginTop: 3 },
  iconButton: { alignItems: 'center', backgroundColor: colors.neutral[0], borderRadius: 20, height: 40, justifyContent: 'center', width: 40 },
  badge: { alignItems: 'center', backgroundColor: colors.error[500], borderRadius: 9, height: 18, justifyContent: 'center', minWidth: 18, position: 'absolute', right: -3, top: -3 },
  badgeText: { color: colors.neutral[0], fontFamily: 'System', fontSize: 9, fontWeight: '800' },
  verifiedRow: { alignItems: 'center', alignSelf: 'flex-start', flexDirection: 'row', gap: 5, marginLeft: 57, marginTop: 4 },
  verifiedText: { color: colors.success[700], fontFamily: 'System', fontSize: 10, fontWeight: '700' },
  balanceCard: { borderRadius: radii.lg, elevation: 8, marginTop: 19, minHeight: 190, overflow: 'hidden', padding: 21, shadowColor: colors.primary[700], shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.18, shadowRadius: 18 },
  balanceGlow: { backgroundColor: colors.secondary[500], borderRadius: 100, height: 180, opacity: 0.22, position: 'absolute', right: -50, top: -65, width: 180 },
  balanceTop: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  balanceLabel: { color: 'rgba(255,255,255,0.76)', fontFamily: 'System', fontSize: 12, fontWeight: '600' },
  eyeButton: { padding: 3 },
  balance: { color: colors.neutral[0], fontFamily: 'System', fontSize: 31, fontWeight: '800', letterSpacing: -1, marginTop: 10 },
  balanceBottom: { alignItems: 'flex-end', bottom: 18, flexDirection: 'row', justifyContent: 'space-between', left: 21, position: 'absolute', right: 21 },
  cardMetaLabel: { color: 'rgba(255,255,255,0.64)', fontFamily: 'System', fontSize: 10 },
  cardMetaValue: { color: colors.neutral[0], fontFamily: 'System', fontSize: 12, fontWeight: '700', marginTop: 3 },
  actionRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 18 },
  action: { alignItems: 'center', gap: 8, width: 72 },
  pressed: { opacity: 0.65, transform: [{ scale: 0.96 }] },
  actionLabel: { color: colors.neutral[700], fontFamily: 'System', fontSize: 10, fontWeight: '700', textAlign: 'center' },
  notice: { alignItems: 'center', backgroundColor: colors.primary[50], borderRadius: radii.md, flexDirection: 'row', gap: 8, marginTop: 16, paddingHorizontal: 12, paddingVertical: 11 },
  noticeText: { color: colors.primary[700], flex: 1, fontFamily: 'System', fontSize: 11, fontWeight: '600' },
  dismiss: { color: colors.primary[500], fontFamily: 'System', fontSize: 10, fontWeight: '800' },
  sectionHeader: { marginBottom: 12, marginTop: 26 },
  sectionTitle: { color: colors.neutral[900], fontFamily: 'System', fontSize: 16, fontWeight: '800' },
  viewLink: { color: colors.primary[500], fontFamily: 'System', fontSize: 12, fontWeight: '800' },
  qrCard: { alignItems: 'center', backgroundColor: colors.neutral[0], borderColor: colors.neutral[100], borderRadius: radii.md, borderWidth: 1, flexDirection: 'row', gap: 13, padding: 13 },
  qrPreview: { alignItems: 'center', backgroundColor: colors.neutral[0], borderRadius: 13, height: 64, justifyContent: 'center', overflow: 'hidden', width: 64 },
  qrCopy: { flex: 1 },
  qrTitle: { color: colors.neutral[900], fontFamily: 'System', fontSize: 13, fontWeight: '800' },
  qrSubtitle: { color: colors.neutral[500], fontFamily: 'System', fontSize: 11, lineHeight: 16, marginTop: 4 },
  startCard: { backgroundColor: colors.neutral[0], borderColor: colors.neutral[100], borderRadius: radii.md, borderWidth: 1, paddingHorizontal: 13 },
  startRow: { alignItems: 'center', borderBottomColor: colors.neutral[100], borderBottomWidth: 1, flexDirection: 'row', gap: 11, minHeight: 76, paddingVertical: 12 },
  startIconBlue: { alignItems: 'center', backgroundColor: colors.primary[50], borderRadius: 12, height: 36, justifyContent: 'center', width: 36 },
  startIconGreen: { alignItems: 'center', backgroundColor: colors.success[50], borderRadius: 12, height: 36, justifyContent: 'center', width: 36 },
  startCopy: { flex: 1 },
  startTitle: { color: colors.neutral[900], fontFamily: 'System', fontSize: 12, fontWeight: '800' },
  startBody: { color: colors.neutral[500], fontFamily: 'System', fontSize: 10, lineHeight: 15, marginTop: 4 },
  activityLink: { alignItems: 'center', marginTop: 20, padding: 12 },
  activityLinkText: { color: colors.primary[500], fontFamily: 'System', fontSize: 12, fontWeight: '800' },
  activityCard: { backgroundColor: colors.neutral[0], borderColor: colors.neutral[100], borderRadius: radii.md, borderWidth: 1, paddingHorizontal: 13 },
  activityEmpty: { color: colors.neutral[500], fontFamily: 'System', fontSize: 12, lineHeight: 18, paddingVertical: 18 },
  txRow: { alignItems: 'center', borderBottomColor: colors.neutral[100], borderBottomWidth: 1, flexDirection: 'row', minHeight: 66, paddingVertical: 11 },
  txIcon: { alignItems: 'center', borderRadius: 13, height: 36, justifyContent: 'center', marginRight: 11, width: 36 },
  txIconIn: { backgroundColor: colors.success[50] },
  txIconOut: { backgroundColor: colors.primary[50] },
  txCopy: { flex: 1 },
  txTitle: { color: colors.neutral[900], fontFamily: 'System', fontSize: 12, fontWeight: '800' },
  txSub: { color: colors.neutral[400], fontFamily: 'System', fontSize: 10, marginTop: 4 },
  txAmount: { fontFamily: 'System', fontSize: 12, fontWeight: '800' },
  txAmountIn: { color: colors.success[700] },
  txAmountOut: { color: colors.neutral[900] },
});
