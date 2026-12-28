import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Building2, Check, ChevronLeft, CreditCard, Landmark, ShieldCheck } from 'lucide-react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { colors, radii } from '@/constants/theme';
import { PrimaryButton } from '@/components/PrimaryButton';
import { SoftPayLogo } from '@/components/SoftPayLogo';
import { fundWallet, type MoneyResult } from '@/lib/money';
import { formatNaira } from '@/lib/profile';

const quickAmounts = [500, 1000, 2000, 5000, 10000, 20000];

export default function FundWalletScreen() {
  const [method, setMethod] = useState<'bank_transfer' | 'card'>('bank_transfer');
  const [amountText, setAmountText] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{ amount?: string }>({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState<number | null>(null);
  const insets = useSafeAreaInsets();
  const opacity = useSharedValue(0);
  const translateY = useSharedValue(16);

  opacity.value = withTiming(1, { duration: 360 });
  translateY.value = withTiming(0, { duration: 360, easing: Easing.out(Easing.cubic) });
  const entryStyle = useAnimatedStyle(() => ({ opacity: opacity.value, transform: [{ translateY: translateY.value }] }));

  const amount = Number(amountText.replace(/[^\d]/g, ''));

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

            <Text style={styles.label}>How do you want to pay?</Text>
            <View style={styles.methodRow}>
              <Pressable onPress={() => setMethod('bank_transfer')} style={[styles.methodCard, method === 'bank_transfer' && styles.methodCardActive]}>
                <View style={[styles.methodIcon, method === 'bank_transfer' && styles.methodIconActive]}><Landmark color={method === 'bank_transfer' ? colors.neutral[0] : colors.primary[500]} size={19} /></View>
                <Text style={styles.methodTitle}>Bank transfer</Text>
                <Text style={styles.methodCopy}>From any Nigerian bank</Text>
              </Pressable>
              <Pressable onPress={() => setMethod('card')} style={[styles.methodCard, method === 'card' && styles.methodCardActive]}>
                <View style={[styles.methodIcon, method === 'card' && styles.methodIconActive]}><CreditCard color={method === 'card' ? colors.neutral[0] : colors.primary[500]} size={19} /></View>
                <Text style={styles.methodTitle}>Debit card</Text>
                <Text style={styles.methodCopy}>Visa or Mastercard</Text>
              </Pressable>
            </View>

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
