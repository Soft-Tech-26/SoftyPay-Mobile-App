import { useEffect, useState, type ReactNode } from 'react';
import { Linking, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Building2, Check, ChevronDown, ChevronLeft, ChevronUp, Copy, CreditCard, Landmark, MapPin, ShieldCheck, Smartphone, Share2, WalletCards } from 'lucide-react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { colors, radii } from '@/constants/theme';
import { PrimaryButton } from '@/components/PrimaryButton';
import { SoftPayLogo } from '@/components/SoftPayLogo';
import { fundWallet, type MoneyResult } from '@/lib/money';
import { formatNaira } from '@/lib/profile';

import * as Clipboard from 'expo-clipboard';
import { fetchVirtualAccount, type VirtualAccount } from '@/lib/bankAccount';

const quickAmounts = [500, 1000, 2000, 5000, 10000, 20000];

export default function FundWalletScreen() {
  const [method, setMethod] = useState<'bank_transfer' | 'card'>('bank_transfer');
  const [amountText, setAmountText] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{ amount?: string }>({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState<number | null>(null);
  const [bankOpen, setBankOpen] = useState(true);
  const [cashOpen, setCashOpen] = useState(false);
  const [account, setAccount] = useState<VirtualAccount | null>(null);
  const insets = useSafeAreaInsets();
  const opacity = useSharedValue(0);
  const translateY = useSharedValue(16);

  opacity.value = withTiming(1, { duration: 360 });
  translateY.value = withTiming(0, { duration: 360, easing: Easing.out(Easing.cubic) });
  const entryStyle = useAnimatedStyle(() => ({ opacity: opacity.value, transform: [{ translateY: translateY.value }] }));

  const amount = Number(amountText.replace(/[^\d]/g, ''));

  const handleFindAgent = () => {
    const mapUrl = Platform.OS === 'web' ? 'https://www.google.com/maps/search/Softypay+agent' : 'geo:0,0?q=Softypay%20agent';
    void Linking.openURL(mapUrl);
  };

  useEffect(() => {
    let cancelled = false;
    fetchVirtualAccount().then((result) => {
      if (!cancelled) setAccount(result?.virtualAccount ?? null);
    });
    return () => { cancelled = true; };
  }, []);

  const handleSubmit = async () => {
    setFieldErrors({});
    setFormError('');
    if (!amount) {
      setFieldErrors({ amount: 'Enter an amount to add.' });
      return;
    }
    if (amount < 100) {
      setFieldErrors({ amount: 'The minimum funding amount is ₦100.' });
      return;
    }
    setSubmitting(true);
    const result: MoneyResult = await fundWallet(amount, method);
    setSubmitting(false);
    if (!result.ok) {
      setFormError(result.error);
      return;
    }
    setSuccess(amount);
  };

  return (
    <View style={styles.page}>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 18 }]} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <Animated.View style={entryStyle}>
          <View style={styles.header}>
            <Pressable accessibilityLabel="Go back" onPress={() => router.back()} style={styles.backButton}>
              <ChevronLeft color={colors.neutral[900]} size={22} />
            </Pressable>
            <SoftPayLogo size={30} compact />
            <View style={styles.headerSpacer} />
          </View>
          {success !== null ? (
            <View style={styles.successWrap}>
              <View style={styles.successIcon}><Check color={colors.neutral[0]} size={30} strokeWidth={3} /></View>
              <Text style={styles.successTitle}>{formatNaira(success)} added.</Text>
              <Text style={styles.successBody}>Your wallet balance has been updated. The transaction is in your activity trail.</Text>
              <PrimaryButton label="Back to wallet" onPress={() => router.replace('/(tabs)/wallet' as never)} style={styles.successButton} />
            </View>
          ) : (
          <>
            <View style={styles.intro}>
              <Text style={styles.eyebrow}>ADD MONEY</Text>
              <Text style={styles.title}>Fund your wallet.</Text>
              <Text style={styles.subtitle}>Add money instantly from your bank or debit card.</Text>
            </View>

            <Pressable onPress={() => setBankOpen((value) => !value)} style={styles.accordionHeader}><View style={styles.accordionIcon}><Landmark color={colors.neutral[900]} size={24} /></View><View style={styles.accordionCopy}><Text style={styles.accordionTitle}>Transfer from other banks</Text><Text style={styles.accordionSubtitle}>Add money via mobile or internet banking</Text></View>{bankOpen ? <ChevronUp color={colors.neutral[900]} size={22} /> : <ChevronDown color={colors.neutral[900]} size={22} />}</Pressable>
            {bankOpen ? <View style={styles.bankSection}>{account?.account_number ? <View style={styles.accountCard}><Text style={styles.accountLabel}>Account Number</Text><Text style={styles.accountNumber}>{account.account_number}</Text><View style={styles.accountActions}><Pressable onPress={() => void Clipboard.setStringAsync(account.account_number ?? '')} style={styles.accountButton}><Copy color={colors.neutral[900]} size={15} /><Text style={styles.accountButtonText}>Copy Number</Text></Pressable><Pressable onPress={() => void Clipboard.setStringAsync(`${account.account_name ?? 'Softypay wallet'} · ${account.account_number}`)} style={styles.accountButton}><Share2 color={colors.neutral[900]} size={15} /><Text style={styles.accountButtonText}>Share Details</Text></Pressable></View></View> : <View style={styles.accountNotice}><Building2 color={colors.primary[500]} size={19} /><Text style={styles.accountNoticeText}>Your dedicated account number appears here after identity verification. You can also fund with a card below.</Text></View>}<Text style={styles.stepsTitle}>Transfer in 3 steps</Text><StepRow number="1" icon={<Smartphone color={colors.neutral[900]} size={16} />} title="Open banking app" body={'select "Transfer from other banks".'} /><StepRow number="2" icon={<WalletCards color={colors.neutral[900]} size={16} />} title="Enter account details" body="enter the amount and confirm the Softypay wallet." /><StepRow number="3" icon={<Landmark color={colors.neutral[900]} size={16} />} title="Confirm transfer" body="money is credited after the transfer is verified." /></View> : null}
            <Pressable onPress={() => setCashOpen((value) => !value)} style={styles.accordionHeader}><View style={styles.accordionIcon}><WalletCards color={colors.neutral[900]} size={24} /></View><View style={styles.accordionCopy}><Text style={styles.accordionTitle}>By cash deposit</Text><Text style={styles.accordionSubtitle}>Add funds at trusted Softypay shops</Text></View>{cashOpen ? <ChevronUp color={colors.neutral[900]} size={22} /> : <ChevronDown color={colors.neutral[900]} size={22} />}</Pressable>
            {cashOpen ? <View style={styles.cashSection}><Text style={styles.stepsTitle}>How to make a deposit?</Text><StepRow number="1" icon={<WalletCards color={colors.neutral[900]} size={16} />} title="Give cash to an agent" body="visit a trusted Softypay shop and hand over the deposit amount." /><StepRow number="2" icon={<Smartphone color={colors.neutral[900]} size={16} />} title="Verify account details" body="confirm your wallet or account information." /><StepRow number="3" icon={<Landmark color={colors.neutral[900]} size={16} />} title="Confirm completion" body="verify the credited amount before leaving." /><Pressable onPress={handleFindAgent} style={styles.agentButton}><Text style={styles.agentButtonText}>Find the nearest agent</Text><MapPin color={colors.neutral[0]} size={17} /></Pressable></View> : null}

            <Text style={styles.otherTitle}>Other Methods</Text><View style={styles.otherMethods}><Pressable onPress={() => setMethod('card')} style={[styles.otherCard, method === 'card' && styles.otherCardActive]}><View style={[styles.otherTop, styles.otherBlue]} /><View style={styles.otherIcon}><Smartphone color={colors.neutral[900]} size={21} /></View><Text style={styles.otherText}>With USSD</Text><Text style={styles.comingSoon}>Coming soon</Text></Pressable><Pressable onPress={() => setMethod('card')} style={[styles.otherCard, method === 'card' && styles.otherCardActive]}><View style={[styles.otherTop, styles.otherYellow]} /><View style={styles.otherIcon}><CreditCard color={colors.neutral[900]} size={21} /></View><Text style={styles.otherText}>With Card</Text><Text style={styles.comingSoon}>Select below</Text></Pressable><Pressable onPress={() => setMethod('bank_transfer')} style={[styles.otherCard, method === 'bank_transfer' && styles.otherCardActive]}><View style={[styles.otherTop, styles.otherGreen]} /><View style={styles.otherIcon}><Landmark color={colors.neutral[900]} size={21} /></View><Text style={styles.otherText}>With Bank</Text><Text style={styles.comingSoon}>Select below</Text></Pressable></View>

            <Text style={styles.label}>Amount to add</Text>
            <View style={[styles.amountField, fieldErrors.amount && styles.fieldError]}>
              <Text style={styles.naira}>₦</Text>
              <TextInput
                accessibilityLabel="Amount"
                keyboardType="number-pad"
                onChangeText={(value) => {
                  setAmountText(value.replace(/[^\d]/g, ''));
                  setFieldErrors((current) => ({ ...current, amount: undefined }));
                }}
                placeholder="0"
                placeholderTextColor={colors.neutral[400]}
                style={styles.amountInput}
                value={amountText}
              />
            </View>
            {fieldErrors.amount ? <Text style={styles.fieldErrorText}>{fieldErrors.amount}</Text> : null}
            <View style={styles.quickRow}>
              {quickAmounts.map((quick) => (
                <Pressable key={quick} onPress={() => { setAmountText(String(quick)); setFieldErrors({}); }} style={[styles.quickChip, amount === quick && styles.quickChipActive]}>
                  <Text style={[styles.quickChipText, amount === quick && styles.quickChipTextActive]}>₦{quick.toLocaleString('en-NG')}</Text>
                </Pressable>
              ))}
            </View>

            {method === 'bank_transfer' ? (
              <View style={styles.infoCard}>
                <Building2 color={colors.primary[500]} size={17} />
                <Text style={styles.infoText}>Bank transfers confirm through your dedicated Softypay account once your identity is verified in the Wallet tab.</Text>
              </View>
            ) : (
              <View style={styles.infoCard}>
                <CreditCard color={colors.primary[500]} size={17} />
                <Text style={styles.infoText}>Card payments are processed through Softypay's secure payment partner. Your card details are never stored by Softypay.</Text>
              </View>
            )}

            {formError ? <Text style={styles.errorText}>{formError}</Text> : null}
            <PrimaryButton
              label={amount ? `Add ${formatNaira(amount)}` : 'Add money'}
              loading={submitting}
              onPress={handleSubmit}
              style={styles.submit}
            />
            <View style={styles.safeRow}>
              <ShieldCheck color={colors.success[500]} size={14} />
              <Text style={styles.safeText}>Every funding is verified and recorded in your activity.</Text>
            </View>
          </>
          )}
        </Animated.View>
      </ScrollView>
    </View>
  );
}

type StepRowProps = { number: string; icon: ReactNode; title: string; body: string };

function StepRow({ number, icon, title, body }: StepRowProps) {
  return <View style={styles.stepRow}><View style={styles.stepIcon}>{icon}</View><View style={styles.stepCopy}><Text style={styles.stepNumber}>STEP {number}</Text><Text style={styles.stepText}><Text style={styles.stepStrong}>{title}, </Text>{body}</Text></View></View>;
}

const styles = StyleSheet.create({
  page: { backgroundColor: colors.neutral[50], flex: 1 },
  content: { flexGrow: 1, paddingBottom: 40, paddingHorizontal: 20 },
  header: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  backButton: { alignItems: 'center', backgroundColor: colors.neutral[0], borderRadius: 20, height: 40, justifyContent: 'center', width: 40 },
  headerSpacer: { width: 40 },
  intro: { marginTop: 30 },
  eyebrow: { color: colors.primary[500], fontFamily: 'System', fontSize: 11, fontWeight: '800', letterSpacing: 1.4 },
  title: { color: colors.neutral[900], fontFamily: 'System', fontSize: 29, fontWeight: '800', letterSpacing: -1.2, marginTop: 8 },
  subtitle: { color: colors.neutral[500], fontFamily: 'System', fontSize: 13, lineHeight: 19, marginTop: 10 },
  label: { color: colors.neutral[700], fontFamily: 'System', fontSize: 12, fontWeight: '700', marginBottom: 10, marginTop: 26 },
  accordionHeader: { alignItems: 'center', backgroundColor: colors.neutral[0], borderBottomColor: colors.neutral[100], borderBottomWidth: 1, flexDirection: 'row', marginHorizontal: -20, minHeight: 84, paddingHorizontal: 20 },
  accordionIcon: { alignItems: 'center', width: 52 },
  accordionCopy: { flex: 1, marginLeft: 12 },
  accordionTitle: { color: colors.neutral[900], fontFamily: 'System', fontSize: 16, fontWeight: '800', textTransform: 'capitalize' },
  accordionSubtitle: { color: colors.neutral[700], fontFamily: 'System', fontSize: 11, marginTop: 5 },
  bankSection: { backgroundColor: colors.neutral[0], marginHorizontal: -20, paddingHorizontal: 20, paddingBottom: 20, paddingTop: 4 },
  cashSection: { backgroundColor: colors.neutral[0], marginHorizontal: -20, paddingHorizontal: 20, paddingBottom: 20, paddingTop: 4 },
  accountCard: { backgroundColor: '#F7FBEA', borderRadius: radii.lg, marginTop: 14, padding: 18 },
  accountLabel: { color: colors.neutral[900], fontFamily: 'System', fontSize: 12 },
  accountNumber: { color: colors.neutral[900], fontFamily: 'System', fontSize: 27, fontWeight: '800', letterSpacing: 1, marginTop: 5 },
  accountActions: { flexDirection: 'row', gap: 10, marginTop: 18 },
  accountButton: { alignItems: 'center', backgroundColor: colors.neutral[0], borderRadius: radii.pill, flexDirection: 'row', gap: 6, paddingHorizontal: 14, paddingVertical: 11 },
  accountButtonText: { color: colors.neutral[900], fontFamily: 'System', fontSize: 11, fontWeight: '800' },
  accountNotice: { alignItems: 'center', backgroundColor: colors.primary[50], borderRadius: radii.md, flexDirection: 'row', gap: 9, marginTop: 14, padding: 13 },
  accountNoticeText: { color: colors.primary[700], flex: 1, fontFamily: 'System', fontSize: 11, lineHeight: 17 },
  stepsTitle: { color: colors.neutral[900], fontFamily: 'System', fontSize: 17, fontWeight: '800', marginTop: 22 },
  stepRow: { alignItems: 'flex-start', flexDirection: 'row', gap: 13, marginTop: 18 },
  stepIcon: { alignItems: 'center', backgroundColor: colors.neutral[100], borderRadius: 18, height: 36, justifyContent: 'center', width: 36 },
  stepCopy: { flex: 1 },
  stepNumber: { color: colors.neutral[400], fontFamily: 'System', fontSize: 10, fontWeight: '700' },
  stepText: { color: colors.neutral[900], fontFamily: 'System', fontSize: 13, lineHeight: 19, marginTop: 4 },
  stepStrong: { fontWeight: '800' },
  agentButton: { alignItems: 'center', alignSelf: 'center', backgroundColor: colors.neutral[900], borderRadius: radii.pill, flexDirection: 'row', gap: 8, marginTop: 21, paddingHorizontal: 22, paddingVertical: 13 },
  agentButtonText: { color: colors.neutral[0], fontFamily: 'System', fontSize: 12, fontWeight: '800' },
  otherTitle: { color: colors.neutral[900], fontFamily: 'System', fontSize: 18, fontWeight: '800', marginTop: 28 },
  otherMethods: { flexDirection: 'row', gap: 9, marginTop: 13 },
  otherCard: { backgroundColor: colors.neutral[0], borderColor: colors.neutral[100], borderRadius: radii.md, borderWidth: 1, flex: 1, minHeight: 134, overflow: 'hidden', paddingBottom: 13, position: 'relative' },
  otherCardActive: { borderColor: colors.primary[500], borderWidth: 1.5 },
  otherTop: { height: 48 },
  otherBlue: { backgroundColor: '#CCD9F0' },
  otherYellow: { backgroundColor: '#FFF7CD' },
  otherGreen: { backgroundColor: '#C5F2D6' },
  otherIcon: { alignItems: 'center', alignSelf: 'center', backgroundColor: colors.neutral[50], borderRadius: 23, height: 46, justifyContent: 'center', marginTop: -23, width: 46 },
  otherText: { color: colors.neutral[900], fontFamily: 'System', fontSize: 12, fontWeight: '600', marginTop: 10, textAlign: 'center' },
  comingSoon: { color: colors.neutral[500], fontFamily: 'System', fontSize: 9, marginTop: 3, textAlign: 'center' },
  methodRow: { flexDirection: 'row', gap: 12 },
  methodCard: { backgroundColor: colors.neutral[0], borderColor: colors.neutral[100], borderRadius: radii.md, borderWidth: 1, flex: 1, padding: 14 },
  methodCardActive: { backgroundColor: colors.primary[50], borderColor: colors.primary[500] },
  methodIcon: { alignItems: 'center', backgroundColor: colors.primary[50], borderRadius: 12, height: 38, justifyContent: 'center', width: 38 },
  methodIconActive: { backgroundColor: colors.primary[500] },
  methodTitle: { color: colors.neutral[900], fontFamily: 'System', fontSize: 13, fontWeight: '800', marginTop: 12 },
  methodCopy: { color: colors.neutral[500], fontFamily: 'System', fontSize: 10, marginTop: 4 },
  amountField: { alignItems: 'center', backgroundColor: colors.neutral[0], borderColor: colors.neutral[100], borderRadius: radii.md, borderWidth: 1, flexDirection: 'row', minHeight: 62, paddingHorizontal: 16 },
  fieldError: { borderColor: colors.error[500], borderWidth: 1.4 },
  naira: { color: colors.primary[600] ?? colors.primary[500], fontFamily: 'System', fontSize: 24, fontWeight: '800', marginRight: 8 },
  amountInput: { color: colors.neutral[900], flex: 1, fontFamily: 'System', fontSize: 24, fontWeight: '800' },
  fieldErrorText: { color: colors.error[500], fontFamily: 'System', fontSize: 11, fontWeight: '600', marginTop: 7, paddingHorizontal: 3 },
  quickRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 13 },
  quickChip: { backgroundColor: colors.neutral[0], borderColor: colors.neutral[200], borderRadius: radii.pill, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 8 },
  quickChipActive: { backgroundColor: colors.primary[500], borderColor: colors.primary[500] },
  quickChipText: { color: colors.neutral[700], fontFamily: 'System', fontSize: 12, fontWeight: '700' },
  quickChipTextActive: { color: colors.neutral[0], fontWeight: '800' },
  infoCard: { alignItems: 'flex-start', backgroundColor: colors.primary[50], borderRadius: radii.md, flexDirection: 'row', gap: 9, marginTop: 22, padding: 13 },
  infoText: { color: colors.primary[700], flex: 1, fontFamily: 'System', fontSize: 11, lineHeight: 16 },
  errorText: { backgroundColor: colors.error[50], borderRadius: 10, color: colors.error[700], fontFamily: 'System', fontSize: 12, lineHeight: 18, marginTop: 16, paddingHorizontal: 12, paddingVertical: 10 },
  submit: { marginTop: 20 },
  safeRow: { alignItems: 'center', flexDirection: 'row', gap: 6, justifyContent: 'center', marginTop: 18 },
  safeText: { color: colors.neutral[500], fontFamily: 'System', fontSize: 11 },
  successWrap: { alignItems: 'center', flex: 1, justifyContent: 'center' },
  successIcon: { alignItems: 'center', backgroundColor: colors.success[500], borderRadius: 36, height: 72, justifyContent: 'center', width: 72 },
  successTitle: { color: colors.neutral[900], fontFamily: 'System', fontSize: 23, fontWeight: '800', marginTop: 20 },
  successBody: { color: colors.neutral[500], fontFamily: 'System', fontSize: 13, lineHeight: 19, marginTop: 9, maxWidth: 290, textAlign: 'center' },
  successButton: { marginTop: 26, width: '100%' },
});
