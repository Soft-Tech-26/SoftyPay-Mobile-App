import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { ArrowDownLeft, ArrowUpRight, Bell, ChevronRight, Copy, Eye, EyeOff, Plus, QrCode, ScanLine, Send, ShieldCheck, Sparkles, TrendingDown, WalletCards } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { colors, radii, spacing } from '@/constants/theme';
import { quickActions, transactions } from '@/constants/demo';
import { SoftPayLogo } from '@/components/SoftPayLogo';

const weeklyBars = [
  { day: 'Mon', height: 34 },
  { day: 'Tue', height: 52 },
  { day: 'Wed', height: 42 },
  { day: 'Thu', height: 68 },
  { day: 'Fri', height: 48 },
  { day: 'Sat', height: 78 },
  { day: 'Sun', height: 28 },
] as const;

export default function HomeScreen() {
  const [balanceVisible, setBalanceVisible] = useState(true);
  const [notice, setNotice] = useState('');
  const entrance = useSharedValue(22);
  const opacity = useSharedValue(0);
  const insets = useSafeAreaInsets();

  useEffect(() => {
    entrance.value = withDelay(80, withTiming(0, { duration: 550, easing: Easing.out(Easing.cubic) }));
    opacity.value = withDelay(80, withTiming(1, { duration: 550 }));
  }, [entrance, opacity]);

  const entranceStyle = useAnimatedStyle(() => ({ opacity: opacity.value, transform: [{ translateY: entrance.value }] }));

  const handleAction = (action: (typeof quickActions)[number]['icon']) => {
    if (action === 'scan') {
      router.push('/(tabs)/scan' as never);
      return;
    }
    if (action === 'plus') {
      router.push('/(tabs)/wallet' as never);
      return;
    }
    setNotice(action === 'send' ? 'Recipient search is ready in Send Money.' : 'Your payment details are ready to share.');
  };

  return (
    <View style={styles.page}>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 18 }]} showsVerticalScrollIndicator={false}>
        <Animated.View style={entranceStyle}>
          <View style={styles.header}>
            <View style={styles.profileHeader}>
              <View style={styles.avatar}><Text style={styles.avatarText}>DO</Text><View style={styles.onlineDot} /></View>
              <View><Text style={styles.greeting}>Good morning,</Text><Text style={styles.name}>David Okafor</Text></View>
            </View>
            <Pressable accessibilityLabel="Notifications" onPress={() => router.push('/(tabs)/activity' as never)} style={styles.iconButton}><Bell color={colors.neutral[900]} size={20} /><View style={styles.notificationDot} /></Pressable>
          </View>
          <View style={styles.verifiedRow}><ShieldCheck color={colors.success[500]} size={14} /><Text style={styles.verifiedText}>Identity verified</Text><Text style={styles.walletId}>Wallet ID: SP-7A20F1</Text></View>

          <LinearGradient colors={[colors.primary[700], colors.primary[500], colors.secondary[500]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.balanceCard}>
            <View style={styles.balanceGlow} />
            <View style={styles.balanceTop}><Text style={styles.balanceLabel}>Available balance</Text><Pressable accessibilityLabel={balanceVisible ? 'Hide balance' : 'Show balance'} onPress={() => setBalanceVisible((value) => !value)} style={styles.eyeButton}>{balanceVisible ? <Eye color="rgba(255,255,255,0.9)" size={19} /> : <EyeOff color="rgba(255,255,255,0.9)" size={19} />}</Pressable></View>
            <Text style={styles.balance}>{balanceVisible ? '₦128,450.00' : '₦ •••••••'}</Text>
            <View style={styles.balanceBottom}><View><Text style={styles.cardMetaLabel}>Softypay Wallet</Text><Text style={styles.cardMetaValue}>•••• 0248</Text></View><SoftPayLogo size={35} showWordmark={false} /></View>
          </LinearGradient>

          <View style={styles.actionRow}>{quickActions.map((action) => <Pressable key={action.label} onPress={() => handleAction(action.icon)} style={({ pressed }) => [styles.action, pressed && styles.pressed]}>{<ActionIcon type={action.icon} />}<Text style={styles.actionLabel}>{action.label}</Text></Pressable>)}</View>
          {notice ? <Pressable onPress={() => setNotice('')} style={styles.notice}><Sparkles color={colors.primary[500]} size={16} /><Text style={styles.noticeText}>{notice}</Text><Text style={styles.dismiss}>Dismiss</Text></Pressable> : null}

          <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>Your personal QR</Text><Pressable onPress={() => router.push('/(tabs)/scan' as never)}><Text style={styles.viewLink}>View QR</Text></Pressable></View>
          <View style={styles.qrCard}><View style={styles.qrPreview}><QrCode color={colors.primary[500]} size={52} strokeWidth={1.8} /></View><View style={styles.qrCopy}><Text style={styles.qrTitle}>Get paid instantly</Text><Text style={styles.qrSubtitle}>Share your QR or wallet ID to receive money.</Text><View style={styles.walletIdRow}><Text style={styles.smallId}>SP-7A20F1</Text><Pressable accessibilityLabel="Copy wallet ID" onPress={() => setNotice('Wallet ID copied to clipboard.')}><Copy color={colors.primary[500]} size={14} /></Pressable></View></View><ChevronRight color={colors.neutral[400]} size={19} /></View>

          <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>Weekly overview</Text><Text style={styles.sectionHint}>This week</Text></View>
          <View style={styles.overviewCard}><View style={styles.overviewTop}><View><Text style={styles.overviewLabel}>Spent this week</Text><Text style={styles.overviewValue}>₦12,480.00</Text></View><View style={styles.trendPill}><TrendingDown color={colors.success[500]} size={14} /><Text style={styles.trendText}>12% lower</Text></View></View><View style={styles.chart}><View style={styles.chartLine} />{weeklyBars.map((bar) => <View key={bar.day} style={styles.barColumn}><View style={[styles.bar, { height: bar.height }]} /><Text style={styles.barLabel}>{bar.day}</Text></View>)}</View></View>

          <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>Recent activity</Text><Pressable onPress={() => router.push('/(tabs)/activity' as never)}><Text style={styles.viewLink}>See all</Text></Pressable></View>
          <View style={styles.transactions}>{transactions.slice(0, 3).map((transaction) => <TransactionRow key={transaction.id} {...transaction} />)}</View>
        </Animated.View>
      </ScrollView>
    </View>
  );
}

type ActionIconProps = { type: (typeof quickActions)[number]['icon'] };

function ActionIcon({ type }: ActionIconProps) {
  if (type === 'scan') return <ScanLine color={colors.primary[500]} size={20} />;
  if (type === 'send') return <Send color={colors.primary[500]} size={20} />;
  if (type === 'receive') return <ArrowDownLeft color={colors.primary[500]} size={20} />;
  return <Plus color={colors.primary[500]} size={20} />;
}

type TransactionRowProps = (typeof transactions)[number];

function TransactionRow({ title, subtitle, amount, direction, status, time }: TransactionRowProps) {
  return <View style={styles.transactionRow}><View style={[styles.transactionIcon, direction === 'in' ? styles.inIcon : styles.outIcon]}>{direction === 'in' ? <ArrowDownLeft color={colors.success[500]} size={17} /> : <ArrowUpRight color={colors.primary[500]} size={17} />}</View><View style={styles.transactionCopy}><Text style={styles.transactionTitle}>{title}</Text><Text style={styles.transactionSubtitle}>{subtitle} · {time}</Text></View><View style={styles.transactionAmount}><Text style={[styles.amount, direction === 'in' ? styles.inAmount : styles.outAmount]}>{amount}</Text><Text style={[styles.status, status === 'Pending' && styles.pending]}>{status}</Text></View></View>;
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
  iconButton: { alignItems: 'center', backgroundColor: colors.neutral[0], borderRadius: 20, height: 40, justifyContent: 'center', position: 'relative', width: 40 },
  notificationDot: { backgroundColor: colors.error[500], borderColor: colors.neutral[0], borderRadius: 4, borderWidth: 2, height: 9, position: 'absolute', right: 8, top: 8, width: 9 },
  verifiedRow: { alignItems: 'center', flexDirection: 'row', gap: 5, marginLeft: 57, marginTop: -3 },
  verifiedText: { color: colors.success[700], fontFamily: 'System', fontSize: 10, fontWeight: '700' },
  walletId: { color: colors.neutral[400], fontFamily: 'System', fontSize: 10, marginLeft: 7 },
  balanceCard: { borderRadius: radii.lg, elevation: 8, marginTop: 23, minHeight: 190, overflow: 'hidden', padding: 21, shadowColor: colors.primary[700], shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.18, shadowRadius: 18 },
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
  sectionHeader: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12, marginTop: 26 },
  sectionTitle: { color: colors.neutral[900], fontFamily: 'System', fontSize: 16, fontWeight: '800' },
  sectionHint: { color: colors.neutral[500], fontFamily: 'System', fontSize: 11 },
  viewLink: { color: colors.primary[500], fontFamily: 'System', fontSize: 12, fontWeight: '800' },
  qrCard: { alignItems: 'center', backgroundColor: colors.neutral[0], borderColor: colors.neutral[100], borderRadius: radii.md, borderWidth: 1, flexDirection: 'row', gap: 13, padding: 13 },
  qrPreview: { alignItems: 'center', backgroundColor: colors.primary[50], borderRadius: 13, height: 64, justifyContent: 'center', width: 64 },
  qrCopy: { flex: 1 },
  qrTitle: { color: colors.neutral[900], fontFamily: 'System', fontSize: 13, fontWeight: '800' },
  qrSubtitle: { color: colors.neutral[500], fontFamily: 'System', fontSize: 11, lineHeight: 16, marginTop: 4 },
  walletIdRow: { alignItems: 'center', flexDirection: 'row', gap: 7, marginTop: 7 },
  smallId: { color: colors.primary[500], fontFamily: 'System', fontSize: 10, fontWeight: '800', letterSpacing: 0.6 },
  overviewCard: { backgroundColor: colors.neutral[0], borderColor: colors.neutral[100], borderRadius: radii.md, borderWidth: 1, padding: 16 },
  overviewTop: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  overviewLabel: { color: colors.neutral[500], fontFamily: 'System', fontSize: 11 },
  overviewValue: { color: colors.neutral[900], fontFamily: 'System', fontSize: 20, fontWeight: '800', letterSpacing: -0.6, marginTop: 5 },
  trendPill: { alignItems: 'center', backgroundColor: colors.success[50], borderRadius: radii.pill, flexDirection: 'row', gap: 4, paddingHorizontal: 9, paddingVertical: 7 },
  trendText: { color: colors.success[700], fontFamily: 'System', fontSize: 10, fontWeight: '800' },
  chart: { alignItems: 'flex-end', flexDirection: 'row', height: 112, justifyContent: 'space-between', marginTop: 17, position: 'relative' },
  chartLine: { backgroundColor: colors.neutral[100], bottom: 24, height: 1, left: 0, position: 'absolute', right: 0 },
  barColumn: { alignItems: 'center', justifyContent: 'flex-end', width: 26 },
  bar: { backgroundColor: colors.primary[500], borderRadius: 6, minHeight: 8, opacity: 0.92, width: 12 },
  barLabel: { color: colors.neutral[400], fontFamily: 'System', fontSize: 9, marginTop: 8 },
  transactions: { backgroundColor: colors.neutral[0], borderColor: colors.neutral[100], borderRadius: radii.md, borderWidth: 1, paddingHorizontal: 13 },
  transactionRow: { alignItems: 'center', borderBottomColor: colors.neutral[100], borderBottomWidth: 1, flexDirection: 'row', minHeight: 76 },
  transactionIcon: { alignItems: 'center', borderRadius: 13, height: 38, justifyContent: 'center', marginRight: 11, width: 38 },
  inIcon: { backgroundColor: colors.success[50] },
  outIcon: { backgroundColor: colors.primary[50] },
  transactionCopy: { flex: 1 },
  transactionTitle: { color: colors.neutral[900], fontFamily: 'System', fontSize: 12, fontWeight: '700' },
  transactionSubtitle: { color: colors.neutral[500], fontFamily: 'System', fontSize: 10, marginTop: 4 },
  transactionAmount: { alignItems: 'flex-end' },
  amount: { fontFamily: 'System', fontSize: 12, fontWeight: '800' },
  inAmount: { color: colors.success[700] },
  outAmount: { color: colors.neutral[900] },
  status: { color: colors.success[500], fontFamily: 'System', fontSize: 9, fontWeight: '700', marginTop: 4 },
  pending: { color: colors.warning[700] },
});
