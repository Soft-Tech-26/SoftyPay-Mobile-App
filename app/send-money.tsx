import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { ArrowUpRight, AtSign, Check, ChevronLeft, Landmark, QrCode, ShieldCheck } from 'lucide-react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { colors, radii } from '@/constants/theme';
import { PrimaryButton } from '@/components/PrimaryButton';
import { SoftPayLogo } from '@/components/SoftPayLogo';
import { SearchablePicker } from '@/components/SearchablePicker';
import { transferFunds, type MoneyResult } from '@/lib/money';
import { formatNaira } from '@/lib/profile';

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function SendMoneyScreen() {
  const [recipient, setRecipient] = useState('');
  const [amountText, setAmountText] = useState('');
  const [note, setNote] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{ recipient?: string; amount?: string }>({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState<{ amount: number; recipient: string } | null>(null);
  const params = useLocalSearchParams<{ recipient?: string }>();
  const insets = useSafeAreaInsets();
  const opacity = useSharedValue(0);
  const translateY = useSharedValue(16);

  useEffect(() => {
    opacity.value = withTiming(1, { duration: 360 });
    translateY.value = withTiming(0, { duration: 360, easing: Easing.out(Easing.cubic) });
  }, [opacity, translateY]);
  const entryStyle = useAnimatedStyle(() => ({ opacity: opacity.value, transform: [{ translateY: translateY.value }] }));

  useEffect(() => {
    if (typeof params.recipient === 'string') setRecipient(params.recipient);
  }, [params.recipient]);

  const amount = Number(amountText.replace(/[^\d]/g, ''));
  const isEmail = emailPattern.test(recipient.trim());
  const isAccountNumber = /^\d{10}$/.test(recipient.replace(/\s/g, ''));

  const handleSubmit = async () => {
    setFieldErrors({});
    setFormError('');
    const errors: typeof fieldErrors = {};
    const value = recipient.trim();
    if (!value) errors.recipient = 'Enter the recipient account number or email.';
    else if (value.includes('@')) {
      if (!emailPattern.test(value)) errors.recipient = 'Enter a valid email with @ and a dot.';
    } else if (!/^\d{10}$/.test(value.replace(/\s/g, ''))) {
      errors.recipient = 'Enter a 10-digit Softypay account number or a valid email.';
    }
    if (!amount) errors.amount = 'Enter an amount to send.';
    else if (amount < 100) errors.amount = 'The minimum transfer amount is ₦100.';
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }
    setSubmitting(true);
    const result: MoneyResult = await transferFunds(value.replace(/\s/g, ''), amount, note.trim());
    setSubmitting(false);
    if (!result.ok) {
      setFormError(result.error);
      return;
    }
    setSuccess({ amount, recipient: value });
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
          {success ? (
            <View style={styles.successWrap}>
              <View style={styles.successIcon}><Check color={colors.neutral[0]} size={30} strokeWidth={3} /></View>
              <Text style={styles.successTitle}>{formatNaira(success.amount)} sent.</Text>
              <Text style={styles.successBody}>{success.recipient} has received the money. Both wallets were updated instantly.</Text>
              <PrimaryButton label="Back to home" onPress={() => router.replace('/(tabs)' as never)} style={styles.successButton} />
            </View>
          ) : (
          <>
            <View style={styles.intro}>
              <Text style={styles.eyebrow}>TRANSFER</Text>
              <Text style={styles.title}>Send money.</Text>
              <Text style={styles.subtitle}>Transfer to any Softypay account number or email, instantly and free.</Text>
            </View>

            <Text style={styles.label}>Recipient account number or email</Text>
            <View style={[styles.field, fieldErrors.recipient && styles.fieldError]}>
              <View style={styles.fieldIcon}>{isEmail ? <AtSign color={colors.neutral[500]} size={18} /> : <Landmark color={colors.neutral[500]} size={18} />}</View>
              <TextInput
                accessibilityLabel="Recipient account number or email"
                autoCapitalize="none"
                keyboardType={isAccountNumber ? 'number-pad' : 'default'}
                onChangeText={(value) => {
                  setRecipient(value);
                  setFieldErrors((current) => ({ ...current, recipient: undefined }));
                }}
                placeholder="0123456789 or name@example.com"
                placeholderTextColor={colors.neutral[400]}
                style={styles.input}
                value={recipient}
              />
              {isEmail || isAccountNumber ? <Check color={colors.success[500]} size={17} /> : null}
              <Pressable accessibilityLabel="Scan recipient QR code" onPress={() => router.push('/qr-scanner' as never)} style={styles.scanButton}><QrCode color={colors.primary[500]} size={17} /><Text style={styles.scanButtonText}>Scan</Text></Pressable>
            </View>
            {fieldErrors.recipient ? <Text style={styles.fieldErrorText}>{fieldErrors.recipient}</Text> : null}

            <View style={styles.hintCard}>
              <Landmark color={colors.primary[500]} size={15} />
              <Text style={styles.hintText}>Sending to a bank? Use Withdraw instead — Softypay-to-Softypay transfers only need the account number or email above.</Text>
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

            <Text style={styles.label}>Note (optional)</Text>
            <View style={styles.field}>
              <TextInput
                accessibilityLabel="Note"
                onChangeText={setNote}
                placeholder="What is it for?"
                placeholderTextColor={colors.neutral[400]}
                style={styles.input}
                value={note}
              />
            </View>

            {formError ? <Text style={styles.errorText}>{formError}</Text> : null}
            <PrimaryButton
              label={amount ? `Send ${formatNaira(amount)}` : 'Send money'}
              icon={<ArrowUpRight color={colors.neutral[0]} size={18} />}
              loading={submitting}
              onPress={handleSubmit}
              style={styles.submit}
            />
            <View style={styles.safeRow}>
              <ShieldCheck color={colors.success[500]} size={14} />
              <Text style={styles.safeText}>Double-check the details — transfers are instant and final.</Text>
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
  label: { color: colors.neutral[700], fontFamily: 'System', fontSize: 12, fontWeight: '700', marginBottom: 9, marginTop: 24 },
  field: { alignItems: 'center', backgroundColor: colors.neutral[0], borderColor: colors.neutral[100], borderRadius: radii.md, borderWidth: 1, flexDirection: 'row', minHeight: 57, paddingHorizontal: 14 },
  fieldError: { borderColor: colors.error[500], borderWidth: 1.4 },
  fieldIcon: { marginRight: 10 },
  scanButton: { alignItems: 'center', backgroundColor: colors.primary[50], borderRadius: 10, flexDirection: 'row', gap: 4, marginLeft: 7, paddingHorizontal: 9, paddingVertical: 7 },
  scanButtonText: { color: colors.primary[500], fontFamily: 'System', fontSize: 10, fontWeight: '800' },
  hintCard: { alignItems: 'flex-start', backgroundColor: colors.primary[50], borderRadius: radii.sm, flexDirection: 'row', gap: 8, marginTop: 12, padding: 11 },
  hintText: { color: colors.primary[700], flex: 1, fontFamily: 'System', fontSize: 11, lineHeight: 16 },
  input: { color: colors.neutral[900], flex: 1, fontFamily: 'System', fontSize: 14, minHeight: 52 },
  amountField: { alignItems: 'center', backgroundColor: colors.neutral[0], borderColor: colors.neutral[100], borderRadius: radii.md, borderWidth: 1, flexDirection: 'row', minHeight: 62, paddingHorizontal: 16 },
  naira: { color: colors.primary[600] ?? colors.primary[500], fontFamily: 'System', fontSize: 24, fontWeight: '800', marginRight: 8 },
  amountInput: { color: colors.neutral[900], flex: 1, fontFamily: 'System', fontSize: 24, fontWeight: '800' },
  fieldErrorText: { color: colors.error[500], fontFamily: 'System', fontSize: 11, fontWeight: '600', marginTop: 7, paddingHorizontal: 3 },
  errorText: { backgroundColor: colors.error[50], borderRadius: 10, color: colors.error[700], fontFamily: 'System', fontSize: 12, lineHeight: 18, marginTop: 16, paddingHorizontal: 12, paddingVertical: 10 },
  submit: { marginTop: 22 },
  safeRow: { alignItems: 'center', flexDirection: 'row', gap: 6, justifyContent: 'center', marginTop: 18 },
  safeText: { color: colors.neutral[500], fontFamily: 'System', fontSize: 11 },
  successWrap: { alignItems: 'center', flex: 1, justifyContent: 'center' },
  successIcon: { alignItems: 'center', backgroundColor: colors.success[500], borderRadius: 36, height: 72, justifyContent: 'center', width: 72 },
  successTitle: { color: colors.neutral[900], fontFamily: 'System', fontSize: 23, fontWeight: '800', marginTop: 20 },
  successBody: { color: colors.neutral[500], fontFamily: 'System', fontSize: 13, lineHeight: 19, marginTop: 9, maxWidth: 290, textAlign: 'center' },
  successButton: { marginTop: 26, width: '100%' },
});
