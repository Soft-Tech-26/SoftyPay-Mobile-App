import { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, ChevronRight, CreditCard, Fingerprint, HelpCircle, KeyRound, Mail, MessageSquareHeart, ScrollText, ShieldQuestion, Smartphone, X } from 'lucide-react-native';
import { colors, radii } from '@/constants/theme';
import { PrimaryButton } from '@/components/PrimaryButton';
import { submitFeedback } from '@/lib/money';
import { readAppSettings, saveAppSettings } from '@/lib/preferences';

type PanelKind = 'feedback' | 'securityQuestions' | 'changePin' | null;

export default function ExtendedSettingsScreen() {
  const [panel, setPanel] = useState<PanelKind>(null);
  const [feedback, setFeedback] = useState('');
  const [feedbackState, setFeedbackState] = useState('');
  const [q1, setQ1] = useState('');
  const [a1, setA1] = useState('');
  const [q2, setQ2] = useState('');
  const [a2, setA2] = useState('');
  const [pin, setPin] = useState('');
  const [pinState, setPinState] = useState('');
  const [busy, setBusy] = useState(false);
  const [emailTransactions, setEmailTransactions] = useState(true);
  const [emailSecurity, setEmailSecurity] = useState(true);
  const insets = useSafeAreaInsets();

  useEffect(() => {
    void readAppSettings().then((settings) => {
      setEmailTransactions(settings.emailTransactions);
      setEmailSecurity(settings.emailSecurity);
    });
  }, []);

  const closePanel = () => setPanel(null);

  const saveQuestions = async () => {
    if (q1.trim().length < 3 || a1.trim().length < 2 || q2.trim().length < 3 || a2.trim().length < 2) {
      setPinState('Fill both questions and answers.');
      return;
    }
    const settings = await readAppSettings();
    await saveAppSettings({ ...settings, securityQuestions: [{ question: q1.trim(), answer: a1.trim().toLowerCase() }, { question: q2.trim(), answer: a2.trim().toLowerCase() }] });
    setQ1(''); setA1(''); setQ2(''); setA2('');
    closePanel();
  };

  const savePin = async () => {
    if (!/^\d{4}$/.test(pin)) { setPinState('Your payment PIN is 4 digits.'); return; }
    const settings = await readAppSettings();
    await saveAppSettings({ ...settings, paymentPin: pin });
    setPin('');
    closePanel();
  };

  const sendFeedback = async () => {
    if (feedback.trim().length < 5) { setFeedbackState('Tell us a little more (at least 5 characters).'); return; }
    setBusy(true);
    const result = await submitFeedback(feedback);
    setBusy(false);
    if (!result.ok) { setFeedbackState(result.error); return; }
    setFeedback('');
    setFeedbackState('');
    closePanel();
  };

  const toggleEmail = async (key: 'emailTransactions' | 'emailSecurity', value: boolean) => {
    if (key === 'emailTransactions') setEmailTransactions(value);
    else setEmailSecurity(value);
    const settings = await readAppSettings();
    await saveAppSettings({ ...settings, [key]: value });
  };

  const row = (label: string, sub: string, icon: React.ReactNode, onPress: () => void, last = false) => (
    <Pressable onPress={onPress} style={[styles.row, !last && styles.rowBorder]}>
      <View style={styles.icon}>{icon}</View>
      <View style={styles.rowCopy}><Text style={styles.rowTitle}>{label}</Text><Text style={styles.rowSub}>{sub}</Text></View>
      <ChevronRight color={colors.neutral[400]} size={17} />
    </Pressable>
  );

  return (
    <View style={styles.page}>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 14 }]} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Pressable accessibilityLabel="Go back" onPress={() => router.back()} style={styles.back}><ArrowLeft color={colors.primary[600]} size={21} /></Pressable>
          <Text style={styles.title}>Settings</Text>
        </View>

        <View style={styles.group}>
          <Text style={styles.groupTitle}>Devices & security</Text>
          <View style={styles.card}>
            {row('Device details', 'Phones signed in to your wallet', <Smartphone color={colors.primary[500]} size={17} />, () => router.push('/device-management' as never))}
            {row('Security settings', 'Password, auto logout, fingerprint', <KeyRound color={colors.primary[500]} size={17} />, () => router.push('/security-settings' as never))}
            {row('Set up security questions', 'Extra proof it is really you', <ShieldQuestion color={colors.primary[500]} size={17} />, () => setPanel('securityQuestions'), true)}
          </View>
        </View>

        <View style={styles.group}>
          <Text style={styles.groupTitle}>Email notifications</Text>
          <View style={styles.card}>
            {row('Transaction emails', emailTransactions ? 'On · receipts and payment alerts' : 'Off', <Mail color={emailTransactions ? colors.success[500] : colors.neutral[400]} size={17} />, () => void toggleEmail('emailTransactions', !emailTransactions))}
            {row('Security emails', emailSecurity ? 'On · new sign-in alerts' : 'Off', <Mail color={emailSecurity ? colors.success[500] : colors.neutral[400]} size={17} />, () => void toggleEmail('emailSecurity', !emailSecurity), true)}
          </View>
        </View>

        <View style={styles.group}>
          <Text style={styles.groupTitle}>Login settings</Text>
          <View style={styles.card}>
            {row('Change password', 'Use a strong, unique password', <KeyRound color={colors.primary[500]} size={17} />, () => router.push('/reset-password' as never))}
            {row('Forgot password', 'Email me a reset link', <HelpCircle color={colors.primary[500]} size={17} />, () => router.push('/forgot-password' as never))}
            {row('Auto logout', 'Lock Softypay after inactivity', <KeyRound color={colors.primary[500]} size={17} />, () => router.push('/security-settings' as never))}
            {row('Fingerprint login', 'Manage fingerprint unlock', <Fingerprint color={colors.primary[500]} size={17} />, () => router.push('/(tabs)/profile' as never), true)}
          </View>
        </View>

        <View style={styles.group}>
          <Text style={styles.groupTitle}>Payment settings</Text>
          <View style={styles.card}>
            {row('Change payment PIN', 'Your 4-digit confirmation PIN', <CreditCard color={colors.primary[500]} size={17} />, () => setPanel('changePin'))}
            {row('Forgot payment PIN', 'Reset it with your password', <HelpCircle color={colors.primary[500]} size={17} />, () => setPanel('changePin'))}
            {row('Fingerprint payments', 'Confirm payments with fingerprint', <Fingerprint color={colors.primary[500]} size={17} />, () => router.push('/security-settings' as never), true)}
          </View>
        </View>

        <View style={styles.group}>
          <Text style={styles.groupTitle}>Feedback & about</Text>
          <View style={styles.card}>
            {row('Feedback & suggestions', 'Tell us what to improve', <MessageSquareHeart color={colors.primary[500]} size={17} />, () => setPanel('feedback'))}
            {row('Terms and conditions', 'The rules of using Softypay', <ScrollText color={colors.primary[500]} size={17} />, () => router.push('/terms' as never))}
            {row('Privacy policy', 'How we protect your data', <ScrollText color={colors.primary[500]} size={17} />, () => router.push('/privacy-policy' as never))}
            {row('Version upgrade', 'Softypay Mobile · v1.0.0 · You are on the latest version', <MessageSquareHeart color={colors.primary[500]} size={17} />, () => undefined, true)}
          </View>
        </View>
        <View style={{ height: 30 }} />
      </ScrollView>

      <Modal animationType="slide" onRequestClose={closePanel} transparent visible={panel !== null}>
        <Pressable onPress={closePanel} style={styles.panelBackdrop}>
          <Pressable style={[styles.panelCard, { backgroundColor: colors.neutral[0] }]} onPress={() => undefined}>
            <View style={styles.panelHeader}>
              <Text style={styles.panelTitle}>{panel === 'feedback' ? 'Feedback & suggestions' : panel === 'changePin' ? 'Change payment PIN' : 'Security questions'}</Text>
              <Pressable accessibilityLabel="Close" onPress={closePanel} style={styles.panelClose}><X color={colors.primary[600]} size={18} /></Pressable>
            </View>
            {panel === 'feedback' ? (
              <View>
                <TextInput editable={!busy} multiline onChangeText={setFeedback} placeholder="What do you like? What should we fix?" placeholderTextColor={colors.neutral[400]} style={[styles.panelInput, styles.panelTextarea]} value={feedback} />
                {feedbackState ? <Text style={styles.panelError}>{feedbackState}</Text> : null}
                <PrimaryButton label={busy ? 'Sending…' : 'Send feedback'} loading={busy} onPress={() => void sendFeedback()} style={{ marginTop: 14 }} />
              </View>
            ) : null}
            {panel === 'changePin' ? (
              <View>
                <Text style={styles.panelCopy}>Choose a new 4-digit PIN. You will use it to confirm payments.</Text>
                <TextInput keyboardType="number-pad" maxLength={4} onChangeText={(text) => { setPin(text.replace(/\D/g, '')); setPinState(''); }} placeholder="4-digit PIN" placeholderTextColor={colors.neutral[400]} secureTextEntry style={styles.panelInput} value={pin} />
                {pinState ? <Text style={styles.panelError}>{pinState}</Text> : null}
                <PrimaryButton label="Save PIN" onPress={() => void savePin()} style={{ marginTop: 14 }} />
              </View>
            ) : null}
            {panel === 'securityQuestions' ? (
              <View>
                <Text style={styles.panelCopy}>Pick two questions only you can answer.</Text>
                <TextInput onChangeText={setQ1} placeholder="Question 1 (e.g. My first school)" placeholderTextColor={colors.neutral[400]} style={styles.panelInput} value={q1} />
                <TextInput onChangeText={setA1} placeholder="Answer 1" placeholderTextColor={colors.neutral[400]} style={styles.panelInput} value={a1} />
                <TextInput onChangeText={setQ2} placeholder="Question 2 (e.g. My mother's town)" placeholderTextColor={colors.neutral[400]} style={styles.panelInput} value={q2} />
                <TextInput onChangeText={setA2} placeholder="Answer 2" placeholderTextColor={colors.neutral[400]} style={styles.panelInput} value={a2} />
                <PrimaryButton label="Save questions" onPress={() => void saveQuestions()} style={{ marginTop: 14 }} />
              </View>
            ) : null}
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { backgroundColor: colors.neutral[50], flex: 1 },
  content: { paddingHorizontal: 20, paddingBottom: 40 },
  header: { alignItems: 'center', flexDirection: 'row', gap: 14 },
  back: { alignItems: 'center', height: 40, justifyContent: 'center', width: 26 },
  title: { color: colors.neutral[900], fontFamily: 'System', fontSize: 25, fontWeight: '500' },
  group: { marginTop: 22 },
  groupTitle: { color: colors.neutral[500], fontFamily: 'System', fontSize: 11, fontWeight: '800', letterSpacing: 0.5, marginBottom: 8, marginLeft: 3, textTransform: 'uppercase' },
  card: { backgroundColor: colors.neutral[0], borderColor: colors.neutral[100], borderRadius: radii.md, borderWidth: 1, paddingHorizontal: 13 },
  row: { alignItems: 'center', flexDirection: 'row', minHeight: 64, paddingVertical: 10 },
  rowBorder: { borderBottomColor: colors.neutral[100], borderBottomWidth: 1 },
  icon: { alignItems: 'center', backgroundColor: colors.primary[50], borderRadius: 10, height: 32, justifyContent: 'center', width: 32 },
  rowCopy: { flex: 1, marginLeft: 11 },
  rowTitle: { color: colors.neutral[900], fontFamily: 'System', fontSize: 12, fontWeight: '800' },
  rowSub: { color: colors.neutral[500], fontFamily: 'System', fontSize: 10, lineHeight: 15, marginTop: 3, maxWidth: 230 },
  panelBackdrop: { backgroundColor: 'rgba(8,13,26,0.55)', flex: 1, justifyContent: 'flex-end' },
  panelCard: { borderTopLeftRadius: radii.xl, borderTopRightRadius: radii.xl, padding: 20 },
  panelHeader: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  panelTitle: { color: colors.neutral[900], fontFamily: 'System', fontSize: 17, fontWeight: '800' },
  panelClose: { alignItems: 'center', backgroundColor: colors.neutral[50], borderRadius: 17, height: 34, justifyContent: 'center', width: 34 },
  panelCopy: { color: colors.neutral[500], fontFamily: 'System', fontSize: 12, lineHeight: 17, marginTop: 8 },
  panelInput: { borderColor: colors.neutral[200], borderRadius: radii.md, borderWidth: 1.2, color: colors.neutral[900], fontFamily: 'System', fontSize: 14, marginTop: 12, paddingHorizontal: 13, paddingVertical: 12 },
  panelTextarea: { minHeight: 110, textAlignVertical: 'top' },
  panelError: { color: colors.error[600], fontFamily: 'System', fontSize: 11, fontWeight: '700', marginTop: 8 },
});
