import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { ArrowUpRight, Check, ChevronLeft, Mail, QrCode, ShieldCheck, UserRound } from 'lucide-react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { colors, radii } from '@/constants/theme';
import { PrimaryButton } from '@/components/PrimaryButton';
import { SoftPayLogo } from '@/components/SoftPayLogo';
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

  opacity.value = withTiming(1, { duration: 360 });
  translateY.value = withTiming(0, { duration: 360, easing: Easing.out(Easing.cubic) });
  const entryStyle = useAnimatedStyle(() => ({ opacity: opacity.value, transform: [{ translateY: translateY.value }] }));

  useEffect(() => {
    if (typeof params.recipient === 'string' && emailPattern.test(params.recipient)) setRecipient(params.recipient);
  }, [params.recipient]);

  const amount = Number(amountText.replace(/[^\d]/g, ''));

  const handleSubmit = async () => {
    setFieldErrors({});
    setFormError('');
    const errors: typeof fieldErrors = {};
    if (!recipient.trim()) errors.recipient = 'Enter the recipient email address.';
    else if (!emailPattern.test(recipient.trim())) errors.recipient = 'Enter a valid email with @ and a dot.';
    if (!amount) errors.amount = 'Enter an amount to send.';
    else if (amount < 100) errors.amount = 'The minimum transfer amount is ₦100.';
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }
    setSubmitting(true);
    const result: MoneyResult = await transferFunds(recipient.trim(), amount, note.trim());
    setSubmitting(false);
    if (!result.ok) {
      setFormError(result.error);
      return;
    }
    setSuccess({ amount, recipient: recipient.trim() });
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
              <Text style={styles.subtitle}>Transfer to any Softypay account instantly, free.</Text>
            </View>

            <Text style={styles.label}>Recipient email</Text>
            <View style={[styles.field, fieldErrors.recipient && styles.fieldError]}>
              <View style={styles.fieldIcon}><Mail color={colors.neutral[500]} size={18} /></View>
              <TextInput
                accessibilityLabel="Recipient email"
                autoCapitalize="none"
                onChangeText={(value) => {
                  setRecipient(value);
                  setFieldErrors((current) => ({ ...current, recipient: undefined }));
                }}
                placeholder="name@example.com"
                placeholderTextColor={colors.neutral[400]}
                style={styles.input}
                value={recipient}
              />
              {emailPattern.test(recipient.trim()) ? <UserRound color={colors.success[500]} size={17} /> : null}
              <Pressable accessibilityLabel="Scan recipient QR code" onPress={() => router.push('/qr-scanner' as never)} style={styles.scanButton}><QrCode color={colors.primary[500]} size={17} /><Text style={styles.scanButtonText}>Scan</Text></Pressable>
            </View>
            {fieldErrors.recipient ? <Text style={styles.fieldErrorText}>{fieldErrors.recipient}</Text> : null}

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
              <Text style={styles.safeText}>Double-check the email — transfers are instant and final.</Text>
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
