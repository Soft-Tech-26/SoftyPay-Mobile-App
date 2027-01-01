import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { ArrowUpFromLine, Check, ChevronLeft, ShieldCheck } from 'lucide-react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { colors, radii } from '@/constants/theme';
import { PrimaryButton } from '@/components/PrimaryButton';
import { SoftPayLogo } from '@/components/SoftPayLogo';
import { SearchablePicker } from '@/components/SearchablePicker';
import { requestWithdrawal, type MoneyResult } from '@/lib/money';
import { fetchOwnWallet, formatNaira } from '@/lib/profile';
import { NIGERIAN_BANKS } from '@/lib/banks';

const quickAmounts = [1000, 2000, 5000, 10000, 20000, 50000];

export default function WithdrawScreen() {
  const [bankCode, setBankCode] = useState<string | null>(null);
  const [accountNumber, setAccountNumber] = useState('');
  const [accountName, setAccountName] = useState('');
  const [amountText, setAmountText] = useState('');
  const [balance, setBalance] = useState<number | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{ bank?: string; accountNumber?: string; amount?: string }>({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState<number | null>(null);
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
    fetchOwnWallet().then((wallet) => { if (!cancelled) setBalance(wallet?.balance ?? 0); });
    return () => { cancelled = true; };
  }, []);

  const amount = Number(amountText.replace(/[^\d]/g, ''));
  const bank = NIGERIAN_BANKS.find((entry) => entry.code === bankCode) ?? null;

  const handleSubmit = async () => {
    setFieldErrors({});
    setFormError('');
    const errors: typeof fieldErrors = {};
    if (!bank) errors.bank = 'Choose your bank.';
    const digits = accountNumber.replace(/\D/g, '');
    if (digits.length !== 10) errors.accountNumber = 'Enter a valid 10-digit account number.';
    if (!amount) errors.amount = 'Enter an amount to withdraw.';
    else if (amount < 500) errors.amount = 'The minimum withdrawal is ₦500.';
    else if (balance !== null && amount > balance) errors.amount = 'This is more than your wallet balance.';
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }
    setSubmitting(true);
    const result: MoneyResult = await requestWithdrawal({
      bankName: bank?.name ?? '',
      bankCode: bank?.code ?? '',
      accountNumber: digits,
      accountName: accountName.trim(),
      amount,
    });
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
              <ChevronLeft color={colors.primary[600]} size={22} />
            </Pressable>
            <SoftPayLogo size={30} compact />
            <View style={styles.headerSpacer} />
          </View>
          {success !== null ? (
            <View style={styles.successWrap}>
              <View style={styles.successIcon}><Check color={colors.neutral[0]} size={30} strokeWidth={3} /></View>
              <Text style={styles.successTitle}>{formatNaira(success)} on the way.</Text>
              <Text style={styles.successBody}>The withdrawal to {bank?.name} · {accountNumber.replace(/\D/g, '')} is processing. It lands in your activity as pending until the bank confirms.</Text>
              <PrimaryButton label="Back to home" onPress={() => router.replace('/(tabs)' as never)} style={styles.successButton} />
            </View>
          ) : (
          <>
            <View style={styles.intro}>
              <Text style={styles.eyebrow}>WITHDRAW</Text>
              <Text style={styles.title}>Send to your bank.</Text>
              <Text style={styles.subtitle}>Available balance: {balance === null ? '…' : formatNaira(balance)}</Text>
            </View>

            <SearchablePicker
              label="Bank"
              placeholder="Choose your bank"
              options={NIGERIAN_BANKS.map((entry) => ({ value: entry.code, label: entry.name }))}
              value={bankCode}
              error={fieldErrors.bank}
              onSelect={(value) => { setBankCode(value); setFieldErrors((current) => ({ ...current, bank: undefined })); }}
              searchPlaceholder="Search banks…"
            />

            <Text style={styles.label}>Account number</Text>
            <View style={[styles.field, fieldErrors.accountNumber && styles.fieldError]}>
              <TextInput
                accessibilityLabel="Account number"
                keyboardType="number-pad"
                maxLength={10}
                onChangeText={(value) => {
                  setAccountNumber(value.replace(/\D/g, ''));
                  setFieldErrors((current) => ({ ...current, accountNumber: undefined }));
                }}
                placeholder="0123456789"
                placeholderTextColor={colors.neutral[400]}
                style={styles.input}
                value={accountNumber}
              />
              {accountNumber.replace(/\D/g, '').length === 10 ? <Check color={colors.success[500]} size={17} /> : null}
            </View>
            {fieldErrors.accountNumber ? <Text style={styles.fieldErrorText}>{fieldErrors.accountNumber}</Text> : null}

            <Text style={styles.label}>Account name (optional)</Text>
            <View style={styles.field}>
              <TextInput
                accessibilityLabel="Account name"
                autoCapitalize="words"
                onChangeText={setAccountName}
                placeholder="e.g. Chidi Okeke"
                placeholderTextColor={colors.neutral[400]}
                style={styles.input}
                value={accountName}
              />
            </View>

            <Text style={styles.label}>Amount</Text>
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

            {formError ? <Text style={styles.errorText}>{formError}</Text> : null}
            <PrimaryButton
              label={amount ? `Withdraw ${formatNaira(amount)}` : 'Withdraw'}
              icon={<ArrowUpFromLine color={colors.neutral[0]} size={18} />}
              loading={submitting}
              onPress={handleSubmit}
              style={styles.submit}
            />
            <View style={styles.safeRow}>
              <ShieldCheck color={colors.success[500]} size={14} />
              <Text style={styles.safeText}>Withdrawals are reviewed and confirmed to your bank.</Text>
            </View>
          </>
          )}
        </Animated.View>
      </ScrollView>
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
  label: { color: colors.neutral[700], fontFamily: 'System', fontSize: 12, fontWeight: '700', marginBottom: 9, marginTop: 22 },
  field: { alignItems: 'center', backgroundColor: colors.neutral[0], borderColor: colors.neutral[100], borderRadius: radii.md, borderWidth: 1, flexDirection: 'row', minHeight: 57, paddingHorizontal: 14 },
  fieldError: { borderColor: colors.error[500], borderWidth: 1.4 },
  input: { color: colors.neutral[900], flex: 1, fontFamily: 'System', fontSize: 14, minHeight: 52 },
  amountField: { alignItems: 'center', backgroundColor: colors.neutral[0], borderColor: colors.neutral[100], borderRadius: radii.md, borderWidth: 1, flexDirection: 'row', minHeight: 62, paddingHorizontal: 16 },
  naira: { color: colors.primary[600] ?? colors.primary[500], fontFamily: 'System', fontSize: 24, fontWeight: '800', marginRight: 8 },
  amountInput: { color: colors.neutral[900], flex: 1, fontFamily: 'System', fontSize: 24, fontWeight: '800' },
  fieldErrorText: { color: colors.error[500], fontFamily: 'System', fontSize: 11, fontWeight: '600', marginTop: 7, paddingHorizontal: 3 },
  quickRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 },
  quickChip: { backgroundColor: colors.neutral[0], borderColor: colors.neutral[200], borderRadius: radii.pill, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 8 },
  quickChipActive: { backgroundColor: colors.primary[500], borderColor: colors.primary[500] },
  quickChipText: { color: colors.neutral[700], fontFamily: 'System', fontSize: 12, fontWeight: '700' },
  quickChipTextActive: { color: colors.neutral[0], fontWeight: '800' },
  errorText: { backgroundColor: colors.error[50], borderRadius: 10, color: colors.error[700], fontFamily: 'System', fontSize: 12, lineHeight: 18, marginTop: 16, paddingHorizontal: 12, paddingVertical: 10 },
  submit: { marginTop: 22 },
  safeRow: { alignItems: 'center', flexDirection: 'row', gap: 6, justifyContent: 'center', marginTop: 18 },
  safeText: { color: colors.neutral[500], fontFamily: 'System', fontSize: 11 },
  successWrap: { alignItems: 'center', flex: 1, justifyContent: 'center' },
  successIcon: { alignItems: 'center', backgroundColor: colors.success[500], borderRadius: 36, height: 72, justifyContent: 'center', width: 72 },
  successTitle: { color: colors.neutral[900], fontFamily: 'System', fontSize: 23, fontWeight: '800', marginTop: 20 },
  successBody: { color: colors.neutral[500], fontFamily: 'System', fontSize: 13, lineHeight: 19, marginTop: 9, maxWidth: 300, textAlign: 'center' },
  successButton: { marginTop: 26, width: '100%' },
});
