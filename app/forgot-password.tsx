import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { ChevronLeft, Mail, MailCheck, ShieldCheck } from 'lucide-react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { colors, radii } from '@/constants/theme';
import { PrimaryButton } from '@/components/PrimaryButton';
import { SoftPayLogo } from '@/components/SoftPayLogo';
import { requestPasswordReset } from '@/lib/auth';

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function ForgotPasswordScreen() {
  const [email, setEmail] = useState('');
  const [fieldError, setFieldError] = useState('');
  const [formError, setFormError] = useState('');
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const opacity = useSharedValue(0);
  const translateY = useSharedValue(18);
  const insets = useSafeAreaInsets();

  useEffect(() => {
    opacity.value = withTiming(1, { duration: 380 });
    translateY.value = withTiming(0, { duration: 380, easing: Easing.out(Easing.cubic) });
  }, [opacity, translateY]);

  const entryStyle = useAnimatedStyle(() => ({ opacity: opacity.value, transform: [{ translateY: translateY.value }] }));

  const handleSubmit = async () => {
    setFieldError('');
    setFormError('');
    if (!email.trim()) {
      setFieldError('Enter the email address on your Softypay account.');
      return;
    }
    if (!email.includes('@') || !email.includes('.')) {
      setFieldError('Your email needs an @ and a dot, e.g. name@example.com.');
      return;
    }
    if (!emailPattern.test(email.trim())) {
      setFieldError('Enter a valid email address.');
      return;
    }

    setLoading(true);
    const result = await requestPasswordReset(email);
    setLoading(false);
    if (result.error) {
      setFormError(result.error);
      return;
    }
    setSent(true);
  };

  return (
    <View style={styles.page}>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 18 }]} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <Animated.View style={entryStyle}>
          <View style={styles.header}>
            <Pressable accessibilityLabel="Go back to login" onPress={() => router.back()} style={styles.backButton}>
              <ChevronLeft color={colors.neutral[900]} size={22} />
            </Pressable>
            <SoftPayLogo size={32} compact />
            <View style={styles.headerSpacer} />
          </View>
          <View style={styles.intro}>
            <Text style={styles.eyebrow}>PASSWORD RECOVERY</Text>
            <Text style={styles.title}>Reset your password.</Text>
            <Text style={styles.subtitle}>
              {sent
                ? 'We sent a secure reset link to your email. It expires shortly, so use it soon.'
                : 'Tell us the email on your account and we will send you a secure link to set a new password.'}
            </Text>
          </View>
          {sent ? (
            <View style={styles.sentCard}>
              <View style={styles.sentIcon}>
                <MailCheck color={colors.success[500]} size={26} />
              </View>
              <Text style={styles.sentTitle}>Check your email</Text>
              <Text style={styles.sentBody}>
                If <Text style={styles.sentEmail}>{email.trim()}</Text> is on a Softypay account, a reset link is on its way. Open the link on
                this phone so it can bring you straight back to the app.
              </Text>
              <Pressable onPress={() => setSent(false)} style={styles.resendRow}>
                <Text style={styles.resendText}>Wrong address? </Text>
                <Text style={styles.resendLink}>Edit and resend</Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.form}>
              <View>
                <View style={[styles.field, fieldError && styles.fieldError]}>
                  <View style={styles.fieldIcon}>
                    <Mail color={colors.neutral[500]} size={18} />
                  </View>
                  <TextInput
                    accessibilityLabel="Email address"
                    autoCapitalize="none"
                    keyboardType="email-address"
                    onChangeText={(value) => {
                      setEmail(value);
                      setFieldError('');
                    }}
                    placeholder="Email address"
                    placeholderTextColor={colors.neutral[400]}
                    style={styles.input}
                    value={email}
                  />
                </View>
                {fieldError ? <Text style={styles.fieldErrorText}>{fieldError}</Text> : null}
              </View>
              {formError ? <Text style={styles.errorText}>{formError}</Text> : null}
              <PrimaryButton label="Send reset link" loading={loading} onPress={handleSubmit} />
            </View>
          )}
          <View style={styles.safeNote}>
            <ShieldCheck color={colors.success[500]} size={15} />
            <Text style={styles.safeNoteText}>Reset links are single-use and expire for your protection.</Text>
          </View>
        </Animated.View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { backgroundColor: colors.neutral[50], flex: 1 },
  content: { flexGrow: 1, paddingBottom: 32, paddingHorizontal: 20, paddingTop: 18 },
  header: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  backButton: { alignItems: 'center', backgroundColor: colors.neutral[0], borderRadius: 20, height: 40, justifyContent: 'center', width: 40 },
  headerSpacer: { width: 40 },
  intro: { marginBottom: 28, marginTop: 38 },
  eyebrow: { color: colors.primary[500], fontFamily: 'System', fontSize: 11, fontWeight: '800', letterSpacing: 1.4, marginBottom: 10 },
  title: { color: colors.neutral[900], fontFamily: 'System', fontSize: 31, fontWeight: '800', letterSpacing: -1.3, lineHeight: 36 },
  subtitle: { color: colors.neutral[500], fontFamily: 'System', fontSize: 14, lineHeight: 21, marginTop: 12 },
  form: { gap: 13 },
  field: { alignItems: 'center', backgroundColor: colors.neutral[0], borderColor: colors.neutral[100], borderRadius: radii.md, borderWidth: 1, flexDirection: 'row', minHeight: 57, paddingHorizontal: 14 },
  fieldError: { borderColor: colors.error[500], borderWidth: 1.4 },
  fieldIcon: { marginRight: 10 },
  input: { color: colors.neutral[900], flex: 1, fontFamily: 'System', fontSize: 14, minHeight: 52 },
  fieldErrorText: { color: colors.error[500], fontFamily: 'System', fontSize: 11, fontWeight: '600', marginTop: 6, paddingHorizontal: 3 },
  errorText: { backgroundColor: colors.error[50], borderRadius: 10, color: colors.error[700], fontFamily: 'System', fontSize: 12, lineHeight: 18, paddingHorizontal: 12, paddingVertical: 10 },
  sentCard: { alignItems: 'center', backgroundColor: colors.neutral[0], borderColor: colors.neutral[100], borderRadius: radii.lg, borderWidth: 1, padding: 24 },
  sentIcon: { alignItems: 'center', backgroundColor: colors.success[50], borderRadius: 30, height: 60, justifyContent: 'center', width: 60 },
  sentTitle: { color: colors.neutral[900], fontFamily: 'System', fontSize: 17, fontWeight: '800', marginTop: 15 },
  sentBody: { color: colors.neutral[500], fontFamily: 'System', fontSize: 12, lineHeight: 19, marginTop: 9, textAlign: 'center' },
  sentEmail: { color: colors.neutral[900], fontWeight: '700' },
  resendRow: { flexDirection: 'row', marginTop: 15 },
  resendText: { color: colors.neutral[500], fontFamily: 'System', fontSize: 12 },
  resendLink: { color: colors.primary[500], fontFamily: 'System', fontSize: 12, fontWeight: '800' },
  safeNote: { alignItems: 'center', flexDirection: 'row', gap: 6, justifyContent: 'center', marginTop: 28 },
  safeNoteText: { color: colors.neutral[500], fontFamily: 'System', fontSize: 11 },
});
