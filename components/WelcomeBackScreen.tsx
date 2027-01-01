import { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Eye, EyeOff, Fingerprint, LockKeyhole, ShieldCheck } from 'lucide-react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { colors, radii } from '@/constants/theme';
import { PrimaryButton } from '@/components/PrimaryButton';
import { SoftPayLogo } from '@/components/SoftPayLogo';
import { maskEmail, type LastAccount } from '@/lib/lastAccount';

type WelcomeBackScreenProps = {
  account: LastAccount;
  fingerprintAvailable: boolean;
  onFingerprint: () => void;
  fingerprintError: string;
  onPasswordSubmit: (password: string) => void;
  onForgotPassword: () => void;
  passwordLoading: boolean;
  passwordError: string;
  onUseOtherAccount: () => void;
};

/*
Opay-style welcome-back: the app opens with the last account's avatar and
masked email. Fingerprint-first (auto-prompts once), with a divider and
"Log in with password" fallback that reveals the password input inline. A
user who never enabled fingerprint sees only the password form.
*/
export function WelcomeBackScreen({
  account,
  fingerprintAvailable,
  onFingerprint,
  fingerprintError,
  onPasswordSubmit,
  onForgotPassword,
  passwordLoading,
  passwordError,
  onUseOtherAccount,
}: WelcomeBackScreenProps) {
  const insets = useSafeAreaInsets();
  const [showPasswordForm, setShowPasswordForm] = useState(!fingerprintAvailable);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const formOpacity = useSharedValue(fingerprintAvailable ? 0 : 1);
  const formHeight = useSharedValue(fingerprintAvailable ? 0 : 1);

  const revealForm = () => {
    setShowPasswordForm(true);
    formOpacity.value = withTiming(1, { duration: 260 });
    formHeight.value = withTiming(1, { duration: 260, easing: Easing.out(Easing.cubic) });
  };

  const formStyle = useAnimatedStyle(() => ({
    opacity: formOpacity.value,
    transform: [{ translateY: (1 - formHeight.value) * 14 }],
  }));

  const initials = `${account.firstName[0] ?? account.email[0] ?? 'S'}${account.lastName[0] ?? ''}`.toUpperCase();
  const contact = account.phone ? maskPhone(account.phone) : maskEmail(account.email);

  return (
    <View style={[styles.page, { paddingTop: insets.top + 12 }]}>
      <View style={styles.topBar}>
        <SoftPayLogo size={34} compact />
        <Pressable accessibilityRole="button" onPress={onUseOtherAccount}><Text style={styles.switchAccount}>Switch Account</Text></Pressable>
      </View>
      <View style={styles.center}>
        <View style={styles.avatar}>
          {account.avatarUrl ? (
            <Image source={{ uri: account.avatarUrl }} style={styles.avatarImage} />
          ) : (
            <Text style={styles.avatarText}>{initials || 'SP'}</Text>
          )}
          <View style={styles.onlineDot} />
        </View>
        <Text style={styles.name}>{account.firstName || 'Welcome back'}</Text>
        <Text style={styles.email}>{contact}</Text>
        <View style={styles.protectionPill}><ShieldCheck color={colors.success[500]} size={14} /><Text style={styles.protectionText}>Auto-Logout Protection</Text></View>

        {fingerprintAvailable ? (
          <Pressable accessibilityLabel="Verify fingerprint" onPress={onFingerprint} style={styles.fingerprintButton}>
            <Fingerprint color={colors.primary[500]} size={56} strokeWidth={1.5} />
            <Text style={styles.fingerprintButtonText}>Verify Fingerprint</Text>
          </Pressable>
        ) : null}
        {fingerprintError ? <Text style={styles.fingerprintError}>{fingerprintError}</Text> : null}

        {showPasswordForm ? (
          <Animated.View style={[styles.passwordArea, formStyle]}>
            {fingerprintAvailable ? <View style={styles.dividerRow}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>or log in with password</Text>
              <View style={styles.dividerLine} />
            </View> : null}
            <View style={styles.field}>
              <View style={styles.fieldIcon}><LockKeyhole color={colors.neutral[500]} size={18} /></View>
              <TextInput
                accessibilityLabel="Password"
                autoCapitalize="none"
                onChangeText={setPassword}
                placeholder="Your password"
                placeholderTextColor={colors.neutral[400]}
                secureTextEntry={!showPassword}
                style={styles.input}
                value={password}
              />
              <Pressable accessibilityLabel={showPassword ? 'Hide password' : 'Show password'} onPress={() => setShowPassword((value) => !value)}>
                {showPassword ? <EyeOff color={colors.neutral[500]} size={18} /> : <Eye color={colors.neutral[500]} size={18} />}
              </Pressable>
            </View>
            {passwordError ? <Text style={styles.errorText}>{passwordError}</Text> : null}
            <Pressable accessibilityRole="button" onPress={onForgotPassword} style={styles.forgotLink}><Text style={styles.forgotText}>Forgot password?</Text></Pressable>
            <PrimaryButton
              label="Log in"
              loading={passwordLoading}
              onPress={() => onPasswordSubmit(password)}
              style={styles.loginButton}
            />
          </Animated.View>
        ) : (
          <Pressable accessibilityRole="button" onPress={revealForm} style={styles.passwordLink}>
            <Text style={styles.passwordLinkText}>Log in with password</Text>
          </Pressable>
        )}
      </View>
      <View style={styles.footer}>
        <Pressable accessibilityRole="button" onPress={onUseOtherAccount}>
          <Text style={styles.otherAccountText}>Use a different account</Text>
        </Pressable>
        <View style={styles.safeRow}>
          <ShieldCheck color={colors.success[500]} size={14} />
          <Text style={styles.safeText}>Secured by Softypay</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { backgroundColor: colors.neutral[50], flex: 1, paddingHorizontal: 20 },
  topBar: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  switchAccount: { color: colors.neutral[900], fontFamily: 'System', fontSize: 14, fontWeight: '600' },
  center: { alignItems: 'center', flex: 1, justifyContent: 'center' },
  avatar: { alignItems: 'center', backgroundColor: colors.primary[100], borderColor: colors.neutral[0], borderRadius: 44, borderWidth: 3, elevation: 6, height: 88, justifyContent: 'center', shadowColor: colors.primary[700], shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.14, shadowRadius: 14, width: 88 },
  avatarText: { color: colors.primary[700], fontFamily: 'System', fontSize: 28, fontWeight: '800' },
  avatarImage: { borderRadius: 44, height: 88, width: 88 },
  onlineDot: { backgroundColor: colors.success[500], borderColor: colors.neutral[0], borderRadius: 8, borderWidth: 2, bottom: 2, height: 15, position: 'absolute', right: 2, width: 15 },
  name: { color: colors.neutral[900], fontFamily: 'System', fontSize: 20, fontWeight: '800', marginTop: 16 },
  email: { color: colors.neutral[900], fontFamily: 'System', fontSize: 22, marginTop: 23 },
  protectionPill: { alignItems: 'center', backgroundColor: colors.success[50], borderRadius: radii.pill, flexDirection: 'row', gap: 6, marginTop: 14, paddingHorizontal: 14, paddingVertical: 8 },
  protectionText: { color: colors.success[500], fontFamily: 'System', fontSize: 12, fontWeight: '700' },
  fingerprintButton: { alignItems: 'center', height: 148, justifyContent: 'center', marginTop: 34, width: 220 },
  fingerprintButtonText: { backgroundColor: colors.primary[500], borderRadius: radii.md, color: colors.neutral[0], fontFamily: 'System', fontSize: 15, fontWeight: '700', marginTop: 16, paddingHorizontal: 24, paddingVertical: 14 },
  fingerprintError: { color: colors.error[700], fontFamily: 'System', fontSize: 12, lineHeight: 18, marginTop: 12, textAlign: 'center' },
  passwordArea: { alignSelf: 'stretch', marginTop: 26 },
  forgotLink: { alignSelf: 'flex-end', marginTop: 10, padding: 4 },
  forgotText: { color: colors.primary[500], fontFamily: 'System', fontSize: 12, fontWeight: '700' },
  dividerRow: { alignItems: 'center', flexDirection: 'row', marginBottom: 18 },
  dividerLine: { backgroundColor: colors.neutral[200], flex: 1, height: 1 },
  dividerText: { color: colors.neutral[400], fontFamily: 'System', fontSize: 11, marginHorizontal: 12 },
  field: { alignItems: 'center', backgroundColor: colors.neutral[0], borderColor: colors.neutral[100], borderRadius: radii.md, borderWidth: 1, flexDirection: 'row', minHeight: 57, paddingHorizontal: 14 },
  fieldIcon: { marginRight: 10 },
  input: { color: colors.neutral[900], flex: 1, fontFamily: 'System', fontSize: 14, minHeight: 52 },
  errorText: { backgroundColor: colors.error[50], borderRadius: 10, color: colors.error[700], fontFamily: 'System', fontSize: 12, lineHeight: 18, marginTop: 12, paddingHorizontal: 12, paddingVertical: 10 },
  loginButton: { marginTop: 14 },
  passwordLink: { marginTop: 30, paddingVertical: 10 },
  passwordLinkText: { color: colors.primary[500], fontFamily: 'System', fontSize: 13, fontWeight: '800' },
  footer: { alignItems: 'center', paddingBottom: 26 },
  otherAccountText: { color: colors.neutral[500], fontFamily: 'System', fontSize: 12, fontWeight: '700' },
  safeRow: { alignItems: 'center', flexDirection: 'row', gap: 5, marginTop: 14 },
  safeText: { color: colors.neutral[400], fontFamily: 'System', fontSize: 10 },
});

function maskPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 7) return phone;
  return `(${digits.slice(0, 3)} **** ${digits.slice(-4)})`;
}
