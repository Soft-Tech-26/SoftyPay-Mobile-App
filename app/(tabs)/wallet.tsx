import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowDownToLine, ArrowUpFromLine, Banknote, Building2, ChevronRight, CreditCard, Info, Landmark, Plus, WalletCards } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { colors, radii } from '@/constants/theme';
import { PrimaryButton } from '@/components/PrimaryButton';
import { MyBankAccountSection } from '@/components/MyBankAccountSection';
import { fetchOwnWallet, formatNaira } from '@/lib/profile';

const fundingMethods = [
  { label: 'Bank transfer', description: 'Fund from any Nigerian bank', icon: Landmark },
  { label: 'Debit card', description: 'Visa or Mastercard', icon: CreditCard },
  { label: 'Virtual account', description: 'Your dedicated Softypay account', icon: Building2 },
];

export default function WalletScreen() {
  const [method, setMethod] = useState('Bank transfer');
  const [showNotice, setShowNotice] = useState(false);
  const [balance, setBalance] = useState<number | null>(null);
  const insets = useSafeAreaInsets();
  const router = useRouter();

  useEffect(() => {
    let cancelled = false;
    fetchOwnWallet().then((wallet) => {
      if (!cancelled) setBalance(wallet ? wallet.balance : 0);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <View style={styles.page}>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 18 }]} showsVerticalScrollIndicator={false}>
        <View style={styles.header}><View><Text style={styles.eyebrow}>WALLET CENTRE</Text><Text style={styles.title}>Your wallet</Text></View><View style={styles.help}><Info color={colors.primary[500]} size={18} /></View></View>
        <LinearGradient colors={[colors.primary[700], colors.primary[500]]} style={styles.walletCard}><View style={styles.cardPattern} /><Text style={styles.walletLabel}>Total available</Text><Text style={styles.walletBalance}>{balance === null ? '…' : formatNaira(balance)}</Text><View style={styles.walletFooter}><View><Text style={styles.walletMeta}>Available to spend</Text><Text style={styles.walletId}>{balance === null ? '' : 'Softypay Wallet · NGN'}</Text></View><WalletCards color="rgba(255,255,255,0.9)" size={28} /></View></LinearGradient>
        <View style={styles.twoActions}><Pressable onPress={() => router.push('/fund-wallet' as never)} style={styles.actionCard}><View style={styles.actionIconBlue}><ArrowDownToLine color={colors.primary[500]} size={19} /></View><Text style={styles.actionTitle}>Add money</Text><Text style={styles.actionCopy}>Fund wallet</Text></Pressable><Pressable onPress={() => setShowNotice(true)} style={styles.actionCard}><View style={styles.actionIconGreen}><ArrowUpFromLine color={colors.success[500]} size={19} /></View><Text style={styles.actionTitle}>Withdraw</Text><Text style={styles.actionCopy}>Send to bank</Text></Pressable></View>
        {showNotice ? <Pressable onPress={() => setShowNotice(false)} style={styles.notice}><Banknote color={colors.primary[500]} size={16} /><Text style={styles.noticeText}>Withdrawals to your bank account are coming soon.</Text><Text style={styles.dismiss}>Close</Text></Pressable> : null}
        <MyBankAccountSection />
        <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>Add money</Text><Text style={styles.sectionHint}>Secure and instant</Text></View>
        <View style={styles.methods}>{fundingMethods.map(({ label, description, icon: Icon }) => <Pressable key={label} onPress={() => setMethod(label)} style={[styles.method, method === label && styles.methodActive]}><View style={[styles.methodIcon, method === label && styles.methodIconActive]}><Icon color={method === label ? colors.neutral[0] : colors.primary[500]} size={18} /></View><View style={styles.methodCopy}><Text style={styles.methodTitle}>{label}</Text><Text style={styles.methodDescription}>{description}</Text></View>{method === label ? <View style={styles.selected}><View style={styles.selectedDot} /></View> : <ChevronRight color={colors.neutral[400]} size={18} />}</Pressable>)}</View>
        <PrimaryButton label={`Continue with ${method}`} icon={<Plus color={colors.neutral[0]} size={18} />} onPress={() => router.push('/fund-wallet' as never)} style={styles.continueButton} />
        <View style={styles.reassurance}><View style={styles.reassuranceIcon}><Info color={colors.primary[500]} size={16} /></View><Text style={styles.reassuranceText}>Your wallet is protected with secure transaction verification. Funds are only marked complete after confirmation.</Text></View>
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
  help: { alignItems: 'center', backgroundColor: colors.neutral[0], borderRadius: 20, height: 40, justifyContent: 'center', width: 40 },
  walletCard: { borderRadius: radii.lg, marginTop: 23, minHeight: 188, overflow: 'hidden', padding: 21 },
  cardPattern: { backgroundColor: colors.secondary[500], borderRadius: 100, height: 170, opacity: 0.22, position: 'absolute', right: -58, top: -63, width: 170 },
  walletLabel: { color: 'rgba(255,255,255,0.7)', fontFamily: 'System', fontSize: 12 },
  walletBalance: { color: colors.neutral[0], fontFamily: 'System', fontSize: 31, fontWeight: '800', letterSpacing: -1, marginTop: 9 },
  walletFooter: { alignItems: 'flex-end', bottom: 18, flexDirection: 'row', justifyContent: 'space-between', left: 21, position: 'absolute', right: 21 },
  walletMeta: { color: 'rgba(255,255,255,0.62)', fontFamily: 'System', fontSize: 10 },
  walletId: { color: colors.neutral[0], fontFamily: 'System', fontSize: 12, fontWeight: '700', marginTop: 4 },
  twoActions: { flexDirection: 'row', gap: 12, marginTop: 16 },
  actionCard: { backgroundColor: colors.neutral[0], borderColor: colors.neutral[100], borderRadius: radii.md, borderWidth: 1, flex: 1, padding: 14 },
  actionIconBlue: { alignItems: 'center', backgroundColor: colors.primary[50], borderRadius: 12, height: 36, justifyContent: 'center', width: 36 },
  actionIconGreen: { alignItems: 'center', backgroundColor: colors.success[50], borderRadius: 12, height: 36, justifyContent: 'center', width: 36 },
  actionTitle: { color: colors.neutral[900], fontFamily: 'System', fontSize: 13, fontWeight: '800', marginTop: 12 },
  actionCopy: { color: colors.neutral[500], fontFamily: 'System', fontSize: 10, marginTop: 4 },
  notice: { alignItems: 'center', backgroundColor: colors.primary[50], borderRadius: radii.md, flexDirection: 'row', gap: 8, marginTop: 15, padding: 11 },
  noticeText: { color: colors.primary[700], flex: 1, fontFamily: 'System', fontSize: 11, fontWeight: '600' },
  dismiss: { color: colors.primary[500], fontFamily: 'System', fontSize: 10, fontWeight: '800' },
  sectionHeader: { alignItems: 'baseline', flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12, marginTop: 27 },
  sectionTitle: { color: colors.neutral[900], fontFamily: 'System', fontSize: 16, fontWeight: '800' },
  sectionHint: { color: colors.neutral[500], fontFamily: 'System', fontSize: 11 },
  methods: { backgroundColor: colors.neutral[0], borderColor: colors.neutral[100], borderRadius: radii.md, borderWidth: 1, paddingHorizontal: 12 },
  method: { alignItems: 'center', borderBottomColor: colors.neutral[100], borderBottomWidth: 1, flexDirection: 'row', minHeight: 75 },
  methodActive: { backgroundColor: colors.primary[50], marginHorizontal: -1, paddingHorizontal: 1 },
  methodIcon: { alignItems: 'center', backgroundColor: colors.primary[50], borderRadius: 12, height: 38, justifyContent: 'center', width: 38 },
  methodIconActive: { backgroundColor: colors.primary[500] },
  methodCopy: { flex: 1, marginLeft: 11 },
  methodTitle: { color: colors.neutral[900], fontFamily: 'System', fontSize: 12, fontWeight: '800' },
  methodDescription: { color: colors.neutral[500], fontFamily: 'System', fontSize: 10, marginTop: 4 },
  selected: { alignItems: 'center', borderColor: colors.primary[500], borderRadius: 8, borderWidth: 1.5, height: 17, justifyContent: 'center', width: 17 },
  selectedDot: { backgroundColor: colors.primary[500], borderRadius: 4, height: 8, width: 8 },
  continueButton: { marginTop: 17 },
  reassurance: { alignItems: 'flex-start', backgroundColor: colors.neutral[0], borderRadius: radii.md, flexDirection: 'row', gap: 9, marginTop: 18, padding: 14 },
  reassuranceIcon: { alignItems: 'center', backgroundColor: colors.primary[50], borderRadius: 10, height: 28, justifyContent: 'center', width: 28 },
  reassuranceText: { color: colors.neutral[500], flex: 1, fontFamily: 'System', fontSize: 10, lineHeight: 16 },
});
