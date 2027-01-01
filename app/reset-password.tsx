import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Check, ChevronLeft, Eye, EyeOff, LockKeyhole, ShieldCheck } from 'lucide-react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { colors, radii } from '@/constants/theme';
import { PrimaryButton } from '@/components/PrimaryButton';
import { SoftPayLogo } from '@/components/SoftPayLogo';
import { supabase } from '@/lib/supabase';

export default function ResetPasswordScreen() {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{ password?: string; confirmPassword?: string; session?: string }>({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const insets = useSafeAreaInsets();
  const opacity = useSharedValue(0);
  const translateY = useSharedValue(18);

  useEffect(() => {
    opacity.value = withTiming(1, { duration: 380 });
    translateY.value = withTiming(0, { duration: 380, easing: Easing.out(Easing.cubic) });
  }, [opacity, translateY]);

  const entryStyle = useAnimatedStyle(() => ({ opacity: opacity.value, transform: [{ translateY: translateY.value }] }));

  const checks = [
    { label: 'At least 8 characters', met: password.length >= 8 },
    { label: 'Uppercase letter', met: /[A-Z]/.test(password) },
    { label: 'Lowercase letter', met: /[a-z]/.test(password) },
    { label: 'Number', met: /\d/.test(password) },
    { label: 'Special sign (!@#$…)', met: /[^A-Za-z0-9]/.test(password) },
  ];

  const handleSubmit = async () => {
    setFieldErrors({});
    setFormError('');
    const errors: typeof fieldErrors = {};

    const allMet = checks.every((check) => check.met);
    if (!password) errors.password = 'Create a new password.';
    else if (!allMet) errors.password = 'Your password does not meet all the rules below yet.';
    if (!confirmPassword) errors.confirmPassword = 'Re-enter your new password to confirm it.';
    else if (confirmPassword !== password) errors.confirmPassword = 'The two passwords do not match.';

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }
    if (!supabase) {
      setFormError('Password reset is temporarily unavailable. Please try again shortly.');
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) {
        setFormError('The reset link has expired or was already used. Request a fresh one from the login page.');
        return;
      }
      setDone(true);
    } catch {
      setFormError('We could not reach Softypay securely. Check your connection and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.page}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.flex}>
        <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 18 }]} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <Animated.View style={entryStyle}>
            <View style={styles.header}>
              <Pressable accessibilityLabel="Go back to login" onPress={() => router.replace('/')} style={styles.backButton}>
                <ChevronLeft color={colors.primary[600]} size={22} />
              </Pressable>
              <SoftPayLogo size={32} compact />
              <View style={styles.headerSpacer} />
            </View>
            <View style={styles.intro}>
              <Text style={styles.eyebrow}>PASSWORD RECOVERY</Text>
              <Text style={styles.title}>{done ? 'Password updated.' : 'Choose a new password.'}</Text>
              <Text style={styles.subtitle}>
                {done
                  ? 'Your password has been changed. You can now log in with it.'
                  : 'Your reset link was verified. Set the new password you want to use for Softypay.'}
              </Text>
            </View>
            {done ? (
              <PrimaryButton label="Go to login" onPress={() => router.replace('/' as never)} />
            ) : (
              <View style={styles.form}>
                <View>
                  <View style={[styles.field, fieldErrors.password && styles.fieldError]}>
                    <View style={styles.fieldIcon}><LockKeyhole color={colors.neutral[500]} size={18} /></View>
                    <TextInput
                      accessibilityLabel="New password"
                      autoCapitalize="none"
                      onChangeText={(value) => {
                        setPassword(value);
                        setFieldErrors((current) => ({ ...current, password: undefined }));
                      }}
                      placeholder="New password"
                      placeholderTextColor={colors.neutral[400]}
                      secureTextEntry={!showPassword}
                      style={styles.input}
                      value={password}
                    />
                    <Pressable accessibilityLabel={showPassword ? 'Hide password' : 'Show password'} onPress={() => setShowPassword((value) => !value)} style={styles.fieldRight}>
                      {showPassword ? <EyeOff color={colors.neutral[500]} size={18} /> : <Eye color={colors.neutral[500]} size={18} />}
                    </Pressable>
                  </View>
                  {fieldErrors.password ? <Text style={styles.fieldErrorText}>{fieldErrors.password}</Text> : null}
                </View>
                <View style={styles.checklist}>
                  {checks.map((check) => (
                    <View key={check.label} style={styles.checklistRow}>
                      <View style={[styles.checklistBox, check.met && styles.checklistBoxMet]}>
                        {check.met ? <Check color={colors.neutral[0]} size={11} /> : null}
                      </View>
                      <Text style={[styles.checklistLabel, check.met && styles.checklistLabelMet]}>{check.label}</Text>
                    </View>
                  ))}
                </View>
                <View>
                  <View style={[styles.field, fieldErrors.confirmPassword && styles.fieldError]}>
                    <View style={styles.fieldIcon}><LockKeyhole color={colors.neutral[500]} size={18} /></View>
                    <TextInput
                      accessibilityLabel="Confirm new password"
                      autoCapitalize="none"
                      onChangeText={(value) => {
                        setConfirmPassword(value);
                        setFieldErrors((current) => ({ ...current, confirmPassword: undefined }));
                      }}
                      placeholder="Confirm new password"
                      placeholderTextColor={colors.neutral[400]}
                      secureTextEntry={!showPassword}
                      style={styles.input}
                      value={confirmPassword}
                    />
                  </View>
                  {fieldErrors.confirmPassword ? <Text style={styles.fieldErrorText}>{fieldErrors.confirmPassword}</Text> : null}
                </View>
                {formError ? <Text style={styles.errorText}>{formError}</Text> : null}
                <PrimaryButton label="Save new password" loading={submitting} onPress={handleSubmit} style={styles.submitButton} />
              </View>
            )}
            <View style={styles.safeNote}>
              <ShieldCheck color={colors.success[500]} size={15} />
              <Text style={styles.safeNoteText}>Choose a password you have not used on another site.</Text>
            </View>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { backgroundColor: colors.neutral[50], flex: 1 },
  flex: { flex: 1 },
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
  fieldRight: { marginLeft: 8 },
  input: { color: colors.neutral[900], flex: 1, fontFamily: 'System', fontSize: 14, minHeight: 52 },
  fieldErrorText: { color: colors.error[500], fontFamily: 'System', fontSize: 11, fontWeight: '600', marginTop: 6, paddingHorizontal: 3 },
  checklist: { backgroundColor: colors.primary[50], borderRadius: radii.md, gap: 7, padding: 13 },
  checklistRow: { alignItems: 'center', flexDirection: 'row', gap: 8 },
  checklistBox: { alignItems: 'center', backgroundColor: colors.neutral[0], borderColor: colors.neutral[200], borderRadius: 6, borderWidth: 1, height: 17, justifyContent: 'center', width: 17 },
  checklistBoxMet: { backgroundColor: colors.success[500], borderColor: colors.success[500] },
  checklistLabel: { color: colors.neutral[700], fontFamily: 'System', fontSize: 11 },
  checklistLabelMet: { color: colors.success[700], fontWeight: '700' },
  errorText: { backgroundColor: colors.error[50], borderRadius: 10, color: colors.error[700], fontFamily: 'System', fontSize: 12, lineHeight: 18, paddingHorizontal: 12, paddingVertical: 10 },
  submitButton: { marginTop: 5 },
  safeNote: { alignItems: 'center', flexDirection: 'row', gap: 6, justifyContent: 'center', marginTop: 28 },
  safeNoteText: { color: colors.neutral[500], fontFamily: 'System', fontSize: 11 },
});
