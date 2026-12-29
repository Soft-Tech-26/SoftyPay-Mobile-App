import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { ArrowRight, BusFront, Check, ChevronDown, ChevronLeft, Eye, EyeOff, Fingerprint, LockKeyhole, Mail, Phone, ShieldCheck, UserRound, Users2 } from 'lucide-react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withSpring, withTiming } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, radii } from '@/constants/theme';
import { PrimaryButton } from '@/components/PrimaryButton';
import { SoftPayLoader } from '@/components/SoftPayLoader';
import { SoftPayLogo } from '@/components/SoftPayLogo';
import { BiometricPromptCard } from '@/components/BiometricPromptCard';
import { FingerprintLoginModal } from '@/components/FingerprintLoginModal';
import { WelcomeBackScreen } from '@/components/WelcomeBackScreen';
import { canUnlockWithBiometrics, hasUserDeclinedBiometrics, loginWithBiometrics, showBiometricPrompt } from '@/lib/biometric';
import { readLastAccount, type LastAccount } from '@/lib/lastAccount';
import { logIn, register as registerUser } from '@/lib/auth';

type AuthMode = 'landing' | 'login' | 'register';
type AccountType = 'user' | 'transporter';
type FieldErrors = Partial<Record<
  'credential' | 'password' | 'fullName' | 'email' | 'phone' | 'accountType' | 'confirmPassword' | 'terms',
  string
>>;

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const heroImage = require('@/assets/images/file_00000000c1e891f4920ad167b7a41249.png');

export default function EntryScreen() {
  const [showSplash, setShowSplash] = useState(true);
  const [authMode, setAuthMode] = useState<AuthMode>('landing');
  const [credential, setCredential] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [accountType, setAccountType] = useState<AccountType | null>(null);
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);
  const [biometricUserId, setBiometricUserId] = useState<string | null>(null);
  const [fingerprintLoginOpen, setFingerprintLoginOpen] = useState(false);
  const [fingerprintAvailable, setFingerprintAvailable] = useState(false);
  const [lastAccount, setLastAccount] = useState<LastAccount | null>(null);
  const [welcomePasswordLoading, setWelcomePasswordLoading] = useState(false);
  const [welcomePasswordError, setWelcomePasswordError] = useState('');
  const [welcomeFingerprintError, setWelcomeFingerprintError] = useState('');
  const { height, width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const logoScale = useSharedValue(0.7);
  const logoOpacity = useSharedValue(0);
  const contentOpacity = useSharedValue(0);
  const contentY = useSharedValue(24);

  useEffect(() => {
    logoOpacity.value = withTiming(1, { duration: 650, easing: Easing.out(Easing.cubic) });
    logoScale.value = withSpring(1, { damping: 12, stiffness: 90 });
    const timer = setTimeout(() => {
      setShowSplash(false);
      contentOpacity.value = withDelay(80, withTiming(1, { duration: 550 }));
      contentY.value = withDelay(80, withTiming(0, { duration: 550, easing: Easing.out(Easing.cubic) }));
    }, 1500);
    return () => clearTimeout(timer);
  }, [contentOpacity, contentY, logoOpacity, logoScale]);

  /*
  Returning user with fingerprint login already enabled on this device: offer
  the fingerprint route on the login form instead of unlocking automatically —
  the user taps "Log in with fingerprint" or uses their password.
  */
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const can = await canUnlockWithBiometrics();
      if (!cancelled) setFingerprintAvailable(can);
    })();
    return () => {
      cancelled = true;
    };
  }, [authMode]);

  /*
  Remembered account: after the splash, show the welcome-back sheet instead of
  the landing page. A live session for that account goes straight in; otherwise
  the user picks fingerprint or password.
  */
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const remembered = await readLastAccount();
      if (cancelled) return;
      if (!remembered) return;
      setLastAccount(remembered);
      const canFingerprint = remembered.fingerprintEnabled && await canUnlockWithBiometrics(remembered.userId);
      if (cancelled) return;
      if (canFingerprint) {
        const { unlocked } = await loginWithBiometrics();
        if (cancelled) return;
        if (unlocked) {
          router.replace('/(tabs)' as never);
          return;
        }
        setWelcomeFingerprintError('Fingerprint verification was not completed. Try again or use your password.');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleWelcomePassword = async (password: string) => {
    if (!password) {
      setWelcomePasswordError('Enter your password.');
      return;
    }
    setWelcomePasswordLoading(true);
    setWelcomePasswordError('');
    setWelcomeFingerprintError('');
    const result = await logIn({ credential: lastAccount?.email ?? '', password });
    setWelcomePasswordLoading(false);
    if (result.error) {
      setWelcomePasswordError(result.error);
      return;
    }
    router.replace('/(tabs)' as never);
  };

  const handleWelcomeFingerprint = async () => {
    setWelcomeFingerprintError('');
    const { unlocked } = await loginWithBiometrics();
    if (unlocked) router.replace('/(tabs)' as never);
    else setWelcomeFingerprintError('Fingerprint verification was not completed. Try again or use your password.');
  };

  const handleFingerprintLogin = async () => {
    const { unlocked } = await loginWithBiometrics();
    if (unlocked) router.replace('/(tabs)' as never);
    else setFingerprintLoginOpen(false);
  };

  const splashLogoStyle = useAnimatedStyle(() => ({ opacity: logoOpacity.value, transform: [{ scale: logoScale.value }] }));
  const contentStyle = useAnimatedStyle(() => ({ opacity: contentOpacity.value, transform: [{ translateY: contentY.value }] }));

  const clearRememberedAccount = async () => {
    setLastAccount(null);
    openAuth('login');
  };

  const passwordChecks = useMemo(() => ([
    { label: 'At least 8 characters', met: password.length >= 8 },
    { label: 'Uppercase letter', met: /[A-Z]/.test(password) },
    { label: 'Lowercase letter', met: /[a-z]/.test(password) },
    { label: 'Number', met: /\d/.test(password) },
    { label: 'Special sign (!@#$…)', met: /[^A-Za-z0-9]/.test(password) },
  ]), [password]);

  const openAuth = (mode: AuthMode) => {
    setFieldErrors({});
    setFormError('');
    setAuthMode(mode);
    contentOpacity.value = 0;
    contentY.value = 18;
    contentOpacity.value = withTiming(1, { duration: 420 });
    contentY.value = withTiming(0, { duration: 420, easing: Easing.out(Easing.cubic) });
  };

  const setErrorFor = (field: keyof FieldErrors, message: string) => {
    setFieldErrors((current) => ({ ...current, [field]: message }));
  };

  const handleAuthSubmit = async () => {
    setFieldErrors({});
    setFormError('');
    const errors: FieldErrors = {};

    if (authMode === 'login') {
      const trimmed = credential.trim();
      if (!trimmed) {
        errors.credential = 'Enter your email or phone number.';
      } else if (trimmed.includes('@')) {
        if (!emailPattern.test(trimmed)) errors.credential = 'Enter a valid email address with @ and a dot.';
      } else if (!/^\d{11}$/.test(trimmed)) {
        errors.credential = 'Enter a valid 11-digit Nigerian phone number.';
      }
      if (!password) errors.password = 'Enter your password.';
      else if (password.length < 6) errors.password = 'Your password must be at least six characters.';
    }

    if (authMode === 'register') {
      if (!accountType) errors.accountType = 'Choose whether you are a user or a transporter.';
      if (fullName.trim().length < 2) errors.fullName = 'Enter your full name.';
      if (!email.trim()) errors.email = 'Enter your email address.';
      else if (!email.includes('@') || !email.includes('.')) errors.email = 'Your email needs an @ and a dot, e.g. name@example.com.';
      else if (!emailPattern.test(email.trim())) errors.email = 'Enter a valid email address.';
      if (!phone.trim()) errors.phone = 'Enter your phone number.';
      else if (phone.replace(/\D/g, '').length !== 11) errors.phone = 'Your phone number must be exactly 11 digits.';
      const allMet = passwordChecks.every((check) => check.met);
      if (!password) errors.password = 'Create a password.';
      else if (!allMet) errors.password = 'Your password does not meet all the rules below yet.';
      if (!confirmPassword) errors.confirmPassword = 'Re-enter your password to confirm it.';
      else if (confirmPassword !== password) errors.confirmPassword = 'The two passwords do not match.';
      if (!acceptedTerms) errors.terms = 'Please accept the Softypay terms to continue.';
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setLoading(true);
    const result = authMode === 'login'
      ? await logIn({ credential, password })
      : await registerUser({ accountType: accountType as AccountType, fullName, email, phone, password });
    setLoading(false);

    if (result.error) {
      setFormError(result.error);
      return;
    }
    if (result.requiresConfirmation) {
      setFormError('Your account was created. Check your email to finish verification, then log in.');
      setAuthMode('login');
      return;
    }
    /*
    After a successful password login OR a completed registration, offer the
    fingerprint prompt once — unless this account chose "don't show again" or
    already has fingerprint login on this device.
    */
    if (result.userId) {
      const declined = await hasUserDeclinedBiometrics(result.userId);
      const alreadyEnabled = await canUnlockWithBiometrics(result.userId);
      if (!declined && !alreadyEnabled) {
        setBiometricUserId(result.userId);
        return;
      }
    }
    router.replace('/(tabs)' as never);
  };

  if (showSplash) {
    return (
      <View style={styles.splash}>
        <Animated.View style={[styles.splashLogo, splashLogoStyle]}>
          <SoftPayLoader size={82} />
          <SoftPayLogo size={56} />
          <Text style={styles.tagline}>Your money. Your freedom.</Text>
        </Animated.View>
        <View style={styles.splashFooter}>
          <Text style={styles.secureText}>SECURE DIGITAL WALLET</Text>
          <View style={styles.progressTrack}><View style={styles.progressValue} /></View>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.page}>
      {lastAccount ? (
        <WelcomeBackScreen
          account={lastAccount}
          fingerprintAvailable={fingerprintAvailable}
          onFingerprint={handleWelcomeFingerprint}
          fingerprintError={welcomeFingerprintError}
          onPasswordSubmit={handleWelcomePassword}
          onForgotPassword={() => router.push('/forgot-password' as never)}
          passwordLoading={welcomePasswordLoading}
          passwordError={welcomePasswordError}
          onUseOtherAccount={clearRememberedAccount}
        />
      ) : (
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.flex}>
        <ScrollView contentContainerStyle={[styles.shell, width > 600 && styles.desktopShell, { paddingTop: insets.top + 18 }]} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <Animated.View style={[styles.content, contentStyle]}>
            {authMode === 'landing' ? (
              <LandingScreen height={Math.max(height, 640)} onCreateAccount={() => openAuth('register')} onLogin={() => openAuth('login')} />
            ) : (
              <AuthScreen
                acceptedTerms={acceptedTerms}
                accountType={accountType}
                authMode={authMode}
                confirmPassword={confirmPassword}
                credential={credential}
                email={email}
                fieldErrors={fieldErrors}
                formError={formError}
                fullName={fullName}
                loading={loading}
                onBack={() => openAuth('landing')}
                onChangeAccountType={(value) => {
                  setAccountType(value);
                  setFieldErrors((current) => ({ ...current, accountType: undefined }));
                }}
                onChangeConfirmPassword={(value) => {
                  setConfirmPassword(value);
                  if (fieldErrors.confirmPassword && value === password) {
                    setFieldErrors((current) => ({ ...current, confirmPassword: undefined }));
                  }
                }}
                onChangeCredential={(value) => {
                  setCredential(value);
                  setFieldErrors((current) => ({ ...current, credential: undefined }));
                }}
                onChangeEmail={(value) => {
                  setEmail(value);
                  setFieldErrors((current) => ({ ...current, email: undefined }));
                }}
                onChangeFullName={(value) => {
                  setFullName(value);
                  setFieldErrors((current) => ({ ...current, fullName: undefined }));
                }}
                onChangePassword={(value) => {
                  setPassword(value);
                  setFieldErrors((current) => ({ ...current, password: undefined }));
                }}
                onChangePhone={(value) => {
                  setPhone(value);
                  setFieldErrors((current) => ({ ...current, phone: undefined }));
                }}
                onForgot={() => router.push('/forgot-password' as never)}
                fingerprintAvailable={fingerprintAvailable}
                onFingerprintLogin={() => setFingerprintLoginOpen(true)}
                onSubmit={handleAuthSubmit}
                onToggleTerms={() => {
                  setAcceptedTerms((value) => !value);
                  setFieldErrors((current) => ({ ...current, terms: undefined }));
                }}
                onToggleMode={() => openAuth(authMode === 'login' ? 'register' : 'login')}
                onTogglePassword={() => setShowPassword((value) => !value)}
                password={password}
                passwordChecks={passwordChecks}
                phone={phone}
                showPassword={showPassword}
              />
            )}
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
      )}
      <BiometricPromptCard
        userId={biometricUserId ?? ''}
        onFinished={(outcome) => {
          setBiometricUserId(null);
          if (outcome === 'enabled') router.replace('/(tabs)' as never);
        }}
      />
      <FingerprintLoginModal
        visible={fingerprintLoginOpen}
        onAuthenticated={handleFingerprintLogin}
        onClose={() => setFingerprintLoginOpen(false)}
      />
    </View>
  );
}

type LandingScreenProps = { height: number; onCreateAccount: () => void; onLogin: () => void };

function LandingScreen({ height, onCreateAccount, onLogin }: LandingScreenProps) {
  return (
    <View style={[styles.landing, { minHeight: height }]}>
      <Image accessibilityLabel="Softypay customer using the app" source={heroImage} style={[StyleSheet.absoluteFill, styles.landingBackgroundImage]} />
      <LinearGradient colors={['rgba(255,255,255,0.82)', 'rgba(255,255,255,0.08)', 'rgba(255,255,255,0.94)']} locations={[0, 0.46, 1]} style={StyleSheet.absoluteFill} />
      <View style={styles.landingInner}>
        <View style={styles.topBar}>
          <SoftPayLogo size={46} compact />
        </View>
        <View style={styles.heroMessage}>
          <Text style={styles.eyebrow}>SIMPLE. SECURE. NIGERIAN.</Text>
          <Text style={styles.welcomeTitle}>Your money.{`\n`}Your freedom.</Text>
          <Text style={styles.welcomeBody}>A simple, secure wallet designed for the way you live and pay in Nigeria.</Text>
        </View>
        <View style={styles.landingBottom}>
          <PrimaryButton label="Create free account" icon={<ArrowRight color={colors.neutral[0]} size={18} />} onPress={onCreateAccount} style={styles.fullButton} />
          <Pressable accessibilityRole="button" onPress={onLogin} style={styles.loginLink}><Text style={styles.loginLinkText}>Already have an account? <Text style={styles.loginLinkStrong}>Log in</Text></Text></Pressable>
          <View style={styles.trustRow}><Check color={colors.success[500]} size={15} /><Text style={styles.trustText}>No hidden fees</Text><View style={styles.dot} /><Check color={colors.success[500]} size={15} /><Text style={styles.trustText}>Made for Nigeria</Text></View>
        </View>
      </View>
    </View>
  );
}

type AuthScreenProps = {
  authMode: 'login' | 'register';
  accountType: AccountType | null;
  acceptedTerms: boolean;
  credential: string;
  password: string;
  passwordChecks: Array<{ label: string; met: boolean }>;
  fullName: string;
  email: string;
  phone: string;
  confirmPassword: string;
  showPassword: boolean;
  loading: boolean;
  fieldErrors: FieldErrors;
  formError: string;
  onBack: () => void;
  onForgot: () => void;
  fingerprintAvailable: boolean;
  onFingerprintLogin: () => void;
  onSubmit: () => void;
  onToggleMode: () => void;
  onTogglePassword: () => void;
  onToggleTerms: () => void;
  onChangeAccountType: (value: AccountType) => void;
  onChangeCredential: (value: string) => void;
  onChangePassword: (value: string) => void;
  onChangeFullName: (value: string) => void;
  onChangeEmail: (value: string) => void;
  onChangePhone: (value: string) => void;
  onChangeConfirmPassword: (value: string) => void;
};

function AuthScreen(props: AuthScreenProps) {
  const isLogin = props.authMode === 'login';
  const [accountPickerOpen, setAccountPickerOpen] = useState(false);
  const authOpacity = useSharedValue(0);
  const authY = useSharedValue(16);

  useEffect(() => {
    authOpacity.value = withTiming(1, { duration: 380 });
    authY.value = withTiming(0, { duration: 380, easing: Easing.out(Easing.cubic) });
  }, [authOpacity, authY]);

  const authEntryStyle = useAnimatedStyle(() => ({ opacity: authOpacity.value, transform: [{ translateY: authY.value }] }));

  return (
    <Animated.View style={authEntryStyle}>
      <View style={styles.authScreen}>
        <View style={styles.authHeader}>
          <Pressable accessibilityLabel="Go back" onPress={props.onBack} style={styles.backButton}><ChevronLeft color={colors.neutral[900]} size={22} /></Pressable>
          <SoftPayLogo size={32} compact />
          <View style={styles.headerSpacer} />
        </View>
        <View style={styles.authIntro}>
          <Text style={styles.authEyebrow}>{isLogin ? 'WELCOME BACK' : 'GET STARTED'}</Text>
          <Text style={styles.authTitle}>{isLogin ? 'Good to see you again.' : 'Set up your Softypay.'}</Text>
          <Text style={styles.authSubtitle}>{isLogin ? 'Log in to continue your secure money journey.' : 'Create an account in under two minutes.'}</Text>
        </View>
        <View style={styles.form}>
          {isLogin ? (
            <Field
              icon={<Mail color={colors.neutral[500]} size={18} />}
              label="Email or phone number"
              value={props.credential}
              onChangeText={props.onChangeCredential}
              autoCapitalize="none"
              error={props.fieldErrors.credential}
            />
          ) : (
            <>
              <Field icon={<UserRound color={colors.neutral[500]} size={18} />} label="Full name" value={props.fullName} onChangeText={props.onChangeFullName} error={props.fieldErrors.fullName} />
              <Field icon={<Mail color={colors.neutral[500]} size={18} />} label="Email address" value={props.email} onChangeText={props.onChangeEmail} autoCapitalize="none" error={props.fieldErrors.email} />
              <Field icon={<Phone color={colors.neutral[500]} size={18} />} label="Phone number" value={props.phone} onChangeText={props.onChangePhone} keyboardType="phone-pad" error={props.fieldErrors.phone} />
              <AccountTypePicker
                value={props.accountType}
                open={accountPickerOpen}
                error={props.fieldErrors.accountType}
                onToggle={() => setAccountPickerOpen((value) => !value)}
                onChange={props.onChangeAccountType}
              />
            </>
          )}
          <Field
            icon={<LockKeyhole color={colors.neutral[500]} size={18} />}
            label="Password"
            value={props.password}
            onChangeText={props.onChangePassword}
            secureTextEntry={!props.showPassword}
            right={<Pressable accessibilityLabel={props.showPassword ? 'Hide password' : 'Show password'} onPress={props.onTogglePassword}>{props.showPassword ? <EyeOff color={colors.neutral[500]} size={18} /> : <Eye color={colors.neutral[500]} size={18} />}</Pressable>}
            error={props.fieldErrors.password}
          />
          {!isLogin ? (
            <View style={styles.checklist}>
              {props.passwordChecks.map((check) => (
                <View key={check.label} style={styles.checklistRow}>
                  <View style={[styles.checklistBox, check.met && styles.checklistBoxMet]}>
                    {check.met ? <Check color={colors.neutral[0]} size={11} /> : null}
                  </View>
                  <Text style={[styles.checklistLabel, check.met && styles.checklistLabelMet]}>{check.label}</Text>
                </View>
              ))}
            </View>
          ) : null}
          {isLogin ? (
            <View style={styles.formOptions}><Pressable onPress={props.onForgot}><Text style={styles.forgotText}>Forgot password?</Text></Pressable>{props.fingerprintAvailable ? <Pressable onPress={props.onFingerprintLogin} style={styles.fingerprintChip}><Fingerprint color={colors.primary[500]} size={15} /><Text style={styles.fingerprintChipText}>Use fingerprint</Text></Pressable> : <Text style={styles.demoHint}>Secure sign in</Text>}</View>
          ) : (
            <>
              <Field icon={<LockKeyhole color={colors.neutral[500]} size={18} />} label="Confirm password" value={props.confirmPassword} onChangeText={props.onChangeConfirmPassword} secureTextEntry={!props.showPassword} error={props.fieldErrors.confirmPassword} />
              <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: props.acceptedTerms }} onPress={props.onToggleTerms} style={styles.termsRow}>
                <View style={[styles.checkbox, props.fieldErrors.terms && styles.checkboxError, props.acceptedTerms && styles.checkboxActive]}>{props.acceptedTerms ? <Check color={colors.neutral[0]} size={13} /> : null}</View>
                <View style={styles.termsCopy}>
                  <Text style={styles.termsText}>I agree to the <Text style={styles.termsLink}>Softypay terms and privacy policy</Text>.</Text>
                  {props.fieldErrors.terms ? <Text style={styles.fieldErrorText}>{props.fieldErrors.terms}</Text> : null}
                </View>
              </Pressable>
            </>
          )}
          {props.formError ? <Text style={styles.errorText}>{props.formError}</Text> : null}
          <PrimaryButton label={isLogin ? 'Log in securely' : 'Create my account'} loading={props.loading} onPress={props.onSubmit} style={styles.submitButton} />
        </View>
        <View style={styles.authFooter}><Text style={styles.authFooterText}>{isLogin ? "Don't have a Softypay account?" : 'Already have a Softypay account?'}</Text><Pressable onPress={props.onToggleMode}><Text style={styles.authFooterLink}>{isLogin ? ' Create one' : ' Log in'}</Text></Pressable></View>
        <View style={styles.safeNote}><ShieldCheck color={colors.success[500]} size={15} /><Text style={styles.safeNoteText}>Your information is encrypted and protected.</Text></View>
      </View>
    </Animated.View>
  );
}

type AccountTypePickerProps = {
  value: AccountType | null;
  open: boolean;
  error?: string;
  onToggle: () => void;
  onChange: (value: AccountType) => void;
};

function AccountTypePicker({ value, open, error, onToggle, onChange }: AccountTypePickerProps) {
  const optionsOpacity = useSharedValue(0);
  const optionsY = useSharedValue(-6);

  useEffect(() => {
    optionsOpacity.value = withTiming(open ? 1 : 0, { duration: 180 });
    optionsY.value = withTiming(open ? 0 : -6, { duration: 180, easing: Easing.out(Easing.cubic) });
  }, [open, optionsOpacity, optionsY]);

  const optionsStyle = useAnimatedStyle(() => ({ opacity: optionsOpacity.value, transform: [{ translateY: optionsY.value }] }));

  return (
    <View style={styles.accountPicker}>
      <Pressable accessibilityRole="button" accessibilityLabel="Choose account type" onPress={onToggle} style={[styles.accountSelect, error && styles.fieldError]}>
        <View style={styles.accountPickerIcon}>{value === 'transporter' ? <BusFront color={colors.primary[500]} size={18} /> : value === 'user' ? <UserRound color={colors.primary[500]} size={18} /> : <Users2 color={colors.neutral[400]} size={18} />}</View>
        <View style={styles.accountPickerCopy}>
          <Text style={styles.accountPickerLabel}>Account type</Text>
          <Text style={[styles.accountPickerValue, !value && styles.accountPickerPlaceholder]}>{value === 'transporter' ? 'Transporter' : value === 'user' ? 'User' : 'Choose account'}</Text>
        </View>
        <ChevronDown color={colors.neutral[500]} size={19} />
      </Pressable>
      {open ? (
        <Animated.View style={[styles.accountOptions, optionsStyle]}>
          <Pressable onPress={() => { onChange('user'); onToggle(); }} style={[styles.accountOption, value === 'user' && styles.accountOptionActive]}><View style={styles.accountOptionIcon}><UserRound color={colors.primary[500]} size={17} /></View><View style={styles.accountOptionCopy}><Text style={styles.accountOptionTitle}>User</Text><Text style={styles.accountOptionDescription}>Send, receive, and manage money.</Text></View></Pressable>
          <Pressable onPress={() => { onChange('transporter'); onToggle(); }} style={[styles.accountOption, value === 'transporter' && styles.accountOptionActive]}><View style={styles.accountOptionIcon}><BusFront color={colors.primary[500]} size={17} /></View><View style={styles.accountOptionCopy}><Text style={styles.accountOptionTitle}>Transporter</Text><Text style={styles.accountOptionDescription}>Accept payments for transport services.</Text></View></Pressable>
        </Animated.View>
      ) : null}
      {error ? <Text style={styles.fieldErrorText}>{error}</Text> : null}
    </View>
  );
}

type FieldProps = {
  icon: ReactNode;
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  secureTextEntry?: boolean;
  right?: React.ReactNode;
  autoCapitalize?: 'none' | 'sentences';
  keyboardType?: 'default' | 'phone-pad';
  error?: string;
};

function Field({ icon, label, value, onChangeText, secureTextEntry = false, right, autoCapitalize = 'sentences', keyboardType = 'default', error }: FieldProps) {
  return (
    <View>
      <View style={[styles.field, error && styles.fieldError]}>
        <View style={styles.fieldIcon}>{icon}</View>
        <TextInput accessibilityLabel={label} autoCapitalize={autoCapitalize} keyboardType={keyboardType} onChangeText={onChangeText} placeholder={label} placeholderTextColor={colors.neutral[400]} secureTextEntry={secureTextEntry} style={styles.input} value={value} />
        <View style={styles.fieldRight}>{right}</View>
      </View>
      {error ? <Text style={styles.fieldErrorText}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  page: { backgroundColor: colors.neutral[50], flex: 1 },
  content: { flexGrow: 1, paddingBottom: 32, paddingHorizontal: 20, paddingTop: 18 },
  desktopShell: { alignSelf: 'center', maxWidth: 460, width: '100%' },
  shell: { flexGrow: 1 },
  splash: { alignItems: 'center', backgroundColor: colors.neutral[0], flex: 1, justifyContent: 'center', padding: 32 },
  splashLogo: { alignItems: 'center' },
  tagline: { color: colors.neutral[500], fontFamily: 'System', fontSize: 14, marginTop: 15 },
  splashFooter: { alignItems: 'center', bottom: 48, position: 'absolute' },
  secureText: { color: colors.neutral[400], fontFamily: 'System', fontSize: 10, fontWeight: '700', letterSpacing: 1.4, marginBottom: 13 },
  progressTrack: { backgroundColor: colors.neutral[100], borderRadius: 4, height: 4, overflow: 'hidden', width: 94 },
  progressValue: { backgroundColor: colors.primary[500], borderRadius: 4, height: '100%', width: '66%' },
  landing: { flex: 1, marginHorizontal: -20, overflow: 'hidden' },
  landingBackgroundImage: { height: '100%', resizeMode: 'cover', width: '100%' },
  landingInner: { flex: 1, justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 18 },
  topBar: { alignItems: 'center', justifyContent: 'center' },
  heroMessage: { alignSelf: 'center', backgroundColor: 'rgba(255,255,255,0.9)', borderColor: 'rgba(255,255,255,0.98)', borderRadius: radii.lg, borderWidth: 1, maxWidth: 350, paddingHorizontal: 20, paddingVertical: 18, width: '100%' },
  eyebrow: { color: colors.primary[500], fontFamily: 'System', fontSize: 10, fontWeight: '800', letterSpacing: 1.3, marginBottom: 10 },
  landingBottom: { paddingBottom: 8, paddingTop: 22 },
  welcomeTitle: { color: colors.neutral[900], fontFamily: 'System', fontSize: 29, fontWeight: '800', letterSpacing: -1.2, lineHeight: 35 },
  welcomeBody: { color: colors.neutral[700], fontFamily: 'System', fontSize: 13, lineHeight: 20, marginTop: 10, maxWidth: 330 },
  fullButton: { marginTop: 24 },
  loginLink: { alignItems: 'center', paddingVertical: 19 },
  loginLinkText: { color: colors.neutral[500], fontFamily: 'System', fontSize: 13 },
  loginLinkStrong: { color: colors.primary[500], fontWeight: '800' },
  trustRow: { alignItems: 'center', flexDirection: 'row', justifyContent: 'center', marginTop: 3 },
  trustText: { color: colors.neutral[500], fontFamily: 'System', fontSize: 10, marginLeft: 4 },
  dot: { backgroundColor: colors.neutral[300], borderRadius: 3, height: 3, marginHorizontal: 10, width: 3 },
  authScreen: { paddingTop: 4 },
  authHeader: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  backButton: { alignItems: 'center', backgroundColor: colors.neutral[0], borderRadius: 20, height: 40, justifyContent: 'center', width: 40 },
  headerSpacer: { width: 40 },
  authIntro: { marginBottom: 28, marginTop: 38 },
  authEyebrow: { color: colors.primary[500], fontFamily: 'System', fontSize: 11, fontWeight: '800', letterSpacing: 1.4, marginBottom: 10 },
  authTitle: { color: colors.neutral[900], fontFamily: 'System', fontSize: 31, fontWeight: '800', letterSpacing: -1.3, lineHeight: 36 },
  authSubtitle: { color: colors.neutral[500], fontFamily: 'System', fontSize: 14, lineHeight: 21, marginTop: 12 },
  form: { gap: 13 },
  field: { alignItems: 'center', backgroundColor: colors.neutral[0], borderColor: colors.neutral[100], borderRadius: radii.md, borderWidth: 1, flexDirection: 'row', minHeight: 57, paddingHorizontal: 14 },
  fieldError: { borderColor: colors.error[500], borderWidth: 1.4 },
  fieldIcon: { marginRight: 10 },
  input: { color: colors.neutral[900], flex: 1, fontFamily: 'System', fontSize: 14, minHeight: 52 },
  fieldErrorText: { color: colors.error[500], fontFamily: 'System', fontSize: 11, fontWeight: '600', marginTop: 6, paddingHorizontal: 3 },
  checklist: { backgroundColor: colors.primary[50], borderRadius: radii.md, gap: 7, padding: 13 },
  checklistRow: { alignItems: 'center', flexDirection: 'row', gap: 8 },
  checklistBox: { alignItems: 'center', backgroundColor: colors.neutral[0], borderColor: colors.neutral[200], borderRadius: 6, borderWidth: 1, height: 17, justifyContent: 'center', width: 17 },
  checklistBoxMet: { backgroundColor: colors.success[500], borderColor: colors.success[500] },
  checklistLabel: { color: colors.neutral[700], fontFamily: 'System', fontSize: 11 },
  checklistLabelMet: { color: colors.success[700], fontWeight: '700' },
  accountPicker: { backgroundColor: colors.neutral[0], borderColor: colors.neutral[100], borderRadius: radii.md, borderWidth: 1, overflow: 'hidden' },
  accountSelect: { alignItems: 'center', flexDirection: 'row', minHeight: 57, paddingHorizontal: 14 },
  accountPickerIcon: { marginRight: 10 },
  accountPickerCopy: { flex: 1 },
  accountPickerLabel: { color: colors.neutral[400], fontFamily: 'System', fontSize: 10, fontWeight: '700' },
  accountPickerValue: { color: colors.neutral[900], fontFamily: 'System', fontSize: 14, fontWeight: '700', marginTop: 3 },
  accountPickerPlaceholder: { color: colors.neutral[400], fontWeight: '600' },
  accountOptions: { borderColor: colors.neutral[100], borderTopWidth: 1, padding: 6 },
  accountOption: { alignItems: 'center', borderRadius: 10, flexDirection: 'row', minHeight: 58, paddingHorizontal: 8 },
  accountOptionActive: { backgroundColor: colors.primary[50] },
  accountOptionIcon: { alignItems: 'center', backgroundColor: colors.primary[50], borderRadius: 10, height: 34, justifyContent: 'center', marginRight: 10, width: 34 },
  accountOptionCopy: { flex: 1 },
  accountOptionTitle: { color: colors.neutral[900], fontFamily: 'System', fontSize: 12, fontWeight: '800' },
  accountOptionDescription: { color: colors.neutral[500], fontFamily: 'System', fontSize: 10, marginTop: 3 },
  fieldRight: { marginLeft: 8 },
  formOptions: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 3 },
  forgotText: { color: colors.primary[500], fontFamily: 'System', fontSize: 12, fontWeight: '700' },
  fingerprintChip: { alignItems: 'center', backgroundColor: colors.primary[50], borderRadius: radii.pill, flexDirection: 'row', gap: 5, paddingHorizontal: 11, paddingVertical: 7 },
  fingerprintChipText: { color: colors.primary[600] ?? colors.primary[500], fontFamily: 'System', fontSize: 11, fontWeight: '800' },
  demoHint: { color: colors.neutral[400], fontFamily: 'System', fontSize: 11 },
  termsRow: { alignItems: 'flex-start', flexDirection: 'row', gap: 9, paddingVertical: 4 },
  checkbox: { alignItems: 'center', borderColor: colors.neutral[300], borderRadius: 6, borderWidth: 1, height: 20, justifyContent: 'center', marginTop: 1, width: 20 },
  checkboxError: { borderColor: colors.error[500], borderWidth: 1.4 },
  checkboxActive: { backgroundColor: colors.primary[500], borderColor: colors.primary[500] },
  termsCopy: { flex: 1 },
  termsText: { color: colors.neutral[500], fontFamily: 'System', fontSize: 12, lineHeight: 19 },
  termsLink: { color: colors.primary[500], fontWeight: '700' },
  errorText: { backgroundColor: colors.error[50], borderRadius: 10, color: colors.error[700], fontFamily: 'System', fontSize: 12, lineHeight: 18, paddingHorizontal: 12, paddingVertical: 10 },
  submitButton: { marginTop: 5 },
  authFooter: { alignItems: 'center', flexDirection: 'row', justifyContent: 'center', marginTop: 27 },
  authFooterText: { color: colors.neutral[500], fontFamily: 'System', fontSize: 13 },
  authFooterLink: { color: colors.primary[500], fontFamily: 'System', fontSize: 13, fontWeight: '800' },
  safeNote: { alignItems: 'center', flexDirection: 'row', gap: 6, justifyContent: 'center', marginTop: 28 },
  safeNoteText: { color: colors.neutral[500], fontFamily: 'System', fontSize: 11 },
});
