import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { Check, ChevronLeft, Globe, Lightbulb, Phone, ShieldCheck, Tv } from 'lucide-react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { colors, radii } from '@/constants/theme';
import { PrimaryButton } from '@/components/PrimaryButton';
import { SoftPayLogo } from '@/components/SoftPayLogo';
import { SearchablePicker } from '@/components/SearchablePicker';
import { payBill, type MoneyResult } from '@/lib/money';
import { formatNaira } from '@/lib/profile';

type BillKind = 'airtime' | 'data' | 'tv' | 'electricity';

const billMeta: Record<BillKind, { title: string; eyebrow: string; targetLabel: string; placeholder: string; icon: typeof Phone }> = {
  airtime: { title: 'Buy airtime.', eyebrow: 'AIRTIME', targetLabel: 'Phone number', placeholder: '08012345678', icon: Phone },
  data: { title: 'Buy data.', eyebrow: 'DATA', targetLabel: 'Phone number', placeholder: '08012345678', icon: Globe },
  tv: { title: 'TV subscription.', eyebrow: 'TV', targetLabel: 'Smartcard / IUC number', placeholder: '1234567890', icon: Tv },
  electricity: { title: 'Electricity bill.', eyebrow: 'ELECTRICITY', targetLabel: 'Meter number', placeholder: '12345678901', icon: Lightbulb },
};

const dataPlans = [
  { value: '500MB', label: '500MB · 30 days', hint: '₦500' },
  { value: '1GB', label: '1GB · 30 days', hint: '₦800' },
  { value: '2.5GB', label: '2.5GB · 30 days', hint: '₦1,500' },
  { value: '5GB', label: '5GB · 30 days', hint: '₦2,500' },
  { value: '10GB', label: '10GB · 30 days', hint: '₦4,200' },
];

const discos = [
  { value: 'ikeja-electric', label: 'Ikeja Electric' },
  { value: 'eko-electric', label: 'Eko Electricity (EKEDC)' },
  { value: 'abujа-electric', label: 'Abuja Electricity (AEDC)' },
  { value: 'port-harcourt-electric', label: 'Port Harcourt Electricity' },
  { value: 'ibadan-electric', label: 'Ibadan Electricity (IBEDC)' },
  { value: 'kano-electric', label: 'Kano Electricity (KEDCO)' },
  { value: 'enugu-electric', label: 'Enugu Electricity (EEDC)' },
  { value: 'kaduna-electric', label: 'Kaduna Electric' },
  { value: 'jos-electric', label: 'Jos Electricity (JED)' },
];

const tvProviders = [
  { value: 'dstv', label: 'DStv' },
  { value: 'gotv', label: 'GOtv' },
  { value: 'startimes', label: 'StarTimes' },
];

const networkOptions = [
  { value: 'mtn', label: 'MTN' },
  { value: 'airtel', label: 'Airtel' },
  { value: 'glo', label: 'Glo' },
  { value: '9mobile', label: '9mobile' },
];

export default function BillsScreen() {
  const params = useLocalSearchParams<{ kind?: string }>();
  const kind: BillKind = params.kind === 'data' || params.kind === 'tv' || params.kind === 'electricity' ? params.kind : 'airtime';
  const meta = billMeta[kind];
  const [provider, setProvider] = useState<string | null>(null);
  const [target, setTarget] = useState('');
  const [amountText, setAmountText] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{ provider?: string; target?: string; amount?: string }>({});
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

  const amount = Number(amountText.replace(/[^\d]/g, ''));
  const providerOptions = kind === 'airtime' || kind === 'data' ? networkOptions : kind === 'tv' ? tvProviders : discos;

  const handleSubmit = async () => {
    setFieldErrors({});
    setFormError('');
    const errors: typeof fieldErrors = {};
    if (!provider) errors.provider = kind === 'airtime' || kind === 'data' ? 'Choose a network.' : kind === 'tv' ? 'Choose a provider.' : 'Choose a Disco.';
    const digits = target.replace(/\D/g, '');
    if (!target.trim()) errors.target = `Enter the ${meta.targetLabel.toLowerCase()}.`;
    else if (kind === 'airtime' || kind === 'data') {
      if (digits.length !== 11) errors.target = 'Enter a valid 11-digit phone number.';
    } else if (digits.length < 8) errors.target = `Enter a valid ${meta.targetLabel.toLowerCase()}.`;
    if (!amount) errors.amount = 'Enter an amount.';
    else if (amount < 50) errors.amount = 'The minimum amount is ₦50.';
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }
    setSubmitting(true);
    const result: MoneyResult = await payBill(kind, `${provider}:${target.trim()}`, amount);
    setSubmitting(false);
    if (!result.ok) {
      setFormError(result.error);
      return;
    }
    setSuccess(amount);
  };

  const BillIcon = meta.icon;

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
              <Text style={styles.successTitle}>{formatNaira(success)} paid.</Text>
              <Text style={styles.successBody}>Your {meta.eyebrow.toLowerCase()} payment was successful. The receipt is in your activity trail.</Text>
              <PrimaryButton label="Back to home" onPress={() => router.replace('/(tabs)' as never)} style={styles.successButton} />
            </View>
          ) : (
          <>
            <View style={styles.intro}>
              <View style={styles.iconWrap}><BillIcon color={colors.primary[500]} size={22} /></View>
              <Text style={styles.eyebrow}>{meta.eyebrow}</Text>
              <Text style={styles.title}>{meta.title}</Text>
              <Text style={styles.subtitle}>Pay from your Softypay wallet instantly.</Text>
            </View>

            {kind === 'airtime' || kind === 'data' ? (
              <SearchablePicker
                label="Network"
                placeholder="Choose network"
                options={networkOptions}
                value={provider}
                error={fieldErrors.provider}
                onSelect={(value) => { setProvider(value); setFieldErrors((current) => ({ ...current, provider: undefined })); }}
                searchPlaceholder="Search network…"
              />
            ) : kind === 'tv' ? (
              <SearchablePicker
                label="Provider"
                placeholder="Choose provider"
                options={tvProviders}
                value={provider}
                error={fieldErrors.provider}
                onSelect={(value) => { setProvider(value); setFieldErrors((current) => ({ ...current, provider: undefined })); }}
                searchPlaceholder="Search provider…"
              />
            ) : (
              <SearchablePicker
                label="Electricity company"
                placeholder="Choose your Disco"
                options={discos}
                value={provider}
                error={fieldErrors.provider}
                onSelect={(value) => { setProvider(value); setFieldErrors((current) => ({ ...current, provider: undefined })); }}
                searchPlaceholder="Search Disco…"
              />
            )}

            {kind === 'data' ? (
              <SearchablePicker
                label="Data plan"
                placeholder="Choose a data plan"
                options={dataPlans}
                value={amountText ? `${amountText} Plan` : null}
                onSelect={(value) => setAmountText(value === '500MB' ? '500' : value === '1GB' ? '800' : value === '2.5GB' ? '1500' : value === '5GB' ? '2500' : '4200')}
                searchPlaceholder="Search plans…"
              />
            ) : null}

            <Text style={styles.label}>{meta.targetLabel}</Text>
            <View style={[styles.field, fieldErrors.target && styles.fieldError]}>
              <TextInput
                accessibilityLabel={meta.targetLabel}
                autoCapitalize="none"
                keyboardType={kind === 'airtime' || kind === 'data' ? 'phone-pad' : 'number-pad'}
                onChangeText={(value) => {
                  setTarget(value);
                  setFieldErrors((current) => ({ ...current, target: undefined }));
                }}
                placeholder={meta.placeholder}
                placeholderTextColor={colors.neutral[400]}
                style={styles.input}
                value={target}
              />
            </View>
            {fieldErrors.target ? <Text style={styles.fieldErrorText}>{fieldErrors.target}</Text> : null}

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

            {formError ? <Text style={styles.errorText}>{formError}</Text> : null}
            <PrimaryButton
              label={amount ? `Pay ${formatNaira(amount)}` : 'Pay now'}
              icon={<BillIcon color={colors.neutral[0]} size={18} />}
              loading={submitting}
              onPress={handleSubmit}
              style={styles.submit}
            />
            <View style={styles.safeRow}>
              <ShieldCheck color={colors.success[500]} size={14} />
              <Text style={styles.safeText}>Payments are verified and recorded in your activity.</Text>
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
  iconWrap: { alignItems: 'center', backgroundColor: colors.primary[50], borderRadius: 24, height: 48, justifyContent: 'center', width: 48 },
  eyebrow: { color: colors.primary[500], fontFamily: 'System', fontSize: 11, fontWeight: '800', letterSpacing: 1.4, marginTop: 14 },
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
