import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Banknote, Building2, CheckCircle2, Clock, Copy, Landmark, RefreshCw, ShieldCheck, XCircle } from 'lucide-react-native';
import * as Clipboard from 'expo-clipboard';
import { colors, radii } from '@/constants/theme';
import { PrimaryButton } from '@/components/PrimaryButton';
import { SearchablePicker } from '@/components/SearchablePicker';
import { NIGERIAN_BANKS } from '@/lib/banks';
import { fetchVirtualAccount, requestVirtualAccount, type VirtualAccount } from '@/lib/bankAccount';

type SectionState = 'loading' | 'verification_required' | 'pending' | 'assigned' | 'failed' | 'unavailable';

const NigerianBanks = NIGERIAN_BANKS;

const idTypeOptions = [
  { value: 'bvn', label: 'BVN', hint: 'Bank Verification Number (11 digits)' },
  { value: 'nin', label: 'NIN', hint: 'National Identification Number (11 digits)' },
  { value: 'both', label: 'Both NIN and BVN', hint: 'Provide both numbers' },
];

export function MyBankAccountSection() {
  const [state, setState] = useState<SectionState>('loading');
  const [account, setAccount] = useState<VirtualAccount | null>(null);
  const [notice, setNotice] = useState('');
  const [verifyOpen, setVerifyOpen] = useState(false);
  const [idType, setIdType] = useState<string | null>(null);
  const [bvn, setBvn] = useState('');
  const [nin, setNin] = useState('');
  const [bankAccountNumber, setBankAccountNumber] = useState('');
  const [bankName, setBankName] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [verifyError, setVerifyError] = useState('');
  const refreshTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const refresh = useCallback(async () => {
    const result = await fetchVirtualAccount();
    if (!result) {
      setState('unavailable');
      return;
    }
    setAccount(result.virtualAccount);
    if (result.virtualAccount?.assignment_status === 'assigned') setState('assigned');
    else if (result.virtualAccount?.assignment_status === 'pending') setState('pending');
    else if (result.virtualAccount?.assignment_status === 'failed') setState('failed');
    else setState('verification_required');
  }, []);

  useEffect(() => {
    void refresh();
    return () => {
      if (refreshTimer.current) clearTimeout(refreshTimer.current);
    };
  }, [refresh]);

  // While Paystack is assigning, poll safely every 20 seconds; stop once resolved.
  useEffect(() => {
    if (state !== 'pending') return;
    refreshTimer.current = setTimeout(() => {
      void refresh();
    }, 20000);
    return () => {
      if (refreshTimer.current) clearTimeout(refreshTimer.current);
    };
  }, [state, refresh]);

  const handleCopy = async () => {
    if (!account?.account_number) return;
    try {
      await Clipboard.setStringAsync(account.account_number);
      setNotice('Account number copied.');
    } catch {
      setNotice('Could not copy. Long-press the number to copy it manually.');
    }
  };

  const handleVerificationSubmit = async () => {
    setVerifyError('');
    if (!idType) {
      setVerifyError('Choose the ID type you want to verify with.');
      return;
    }
    if ((idType === 'bvn' || idType === 'both') && !/^\d{11}$/.test(bvn.trim())) {
      setVerifyError('Enter your 11-digit BVN.');
      return;
    }
    if ((idType === 'nin' || idType === 'both') && !/^\d{11}$/.test(nin.trim())) {
      setVerifyError('Enter your 11-digit NIN.');
      return;
    }
    if (!/^\d{10}$/.test(bankAccountNumber.trim())) {
      setVerifyError('Enter your 10-digit bank account number.');
      return;
    }
    const selectedBank = NigerianBanks.find((bank) => bank.name === bankName);
    if (!selectedBank) {
      setVerifyError('Choose your bank.');
      return;
    }

    setSubmitting(true);
    const result = await requestVirtualAccount({
      bvn: bvn.trim(),
      accountNumber: bankAccountNumber.trim(),
      bankCode: selectedBank.code,
    });
    setSubmitting(false);

    if (!result.ok) {
      setVerifyError(result.error);
      return;
    }

    setVerifyOpen(false);
    setBvn('');
    setNin('');
    setBankAccountNumber('');
    if (result.virtualAccount) setAccount(result.virtualAccount);
    setState('pending');
    setNotice('Identity submitted. Your account details appear here once Paystack confirms.');
  };

  return (
    <View>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>My Bank Account</Text>
        {state === 'assigned' ? <Text style={styles.sectionHint}>Active</Text> : null}
      </View>
      <View style={styles.card}>
        {state === 'loading' ? (
          <View style={styles.centerRow}>
            <ActivityIndicator color={colors.primary[500]} size="small" />
            <Text style={styles.centerText}>Loading your bank account…</Text>
          </View>
        ) : null}

        {state === 'verification_required' ? (
          <View style={styles.centerColumn}>
            <View style={styles.stateIconBlue}>
              <ShieldCheck color={colors.primary[500]} size={22} />
            </View>
            <Text style={styles.stateTitle}>Identity verification required</Text>
            <Text style={styles.stateBody}>Verify your identity to get your own Softypay bank account for funding your wallet.</Text>
            <PrimaryButton label="Verify my identity" onPress={() => setVerifyOpen(true)} style={styles.verifyButton} />
          </View>
        ) : null}

        {state === 'pending' ? (
          <View style={styles.centerColumn}>
            <View style={styles.stateIconBlue}>
              <Clock color={colors.primary[500]} size={22} />
            </View>
            <Text style={styles.stateTitle}>Creating your bank account…</Text>
            <Text style={styles.stateBody}>Paystack is assigning your dedicated account. This usually completes within a few minutes.</Text>
            <Pressable accessibilityRole="button" onPress={() => void refresh()} style={styles.refreshRow}>
              <RefreshCw color={colors.primary[500]} size={13} />
              <Text style={styles.refreshText}>Check again now</Text>
            </Pressable>
          </View>
        ) : null}

        {state === 'assigned' && account ? (
          <View>
            <View style={styles.assignedRow}>
              <View style={styles.stateIconGreen}>
                <CheckCircle2 color={colors.success[500]} size={20} />
              </View>
              <View style={styles.assignedCopy}>
                <Text style={styles.assignedTitle}>Bank account successfully created.</Text>
                <Text style={styles.assignedBank}>{account.bank_name ?? 'Bank'} · {account.currency}</Text>
              </View>
              <View style={styles.activePill}>
                <Text style={styles.activePillText}>Active</Text>
              </View>
            </View>
            <View style={styles.detailBlock}>
              <Text style={styles.detailLabel}>Account name</Text>
              <Text style={styles.detailValue}>{account.account_name ?? '—'}</Text>
            </View>
            <View style={styles.detailBlock}>
              <Text style={styles.detailLabel}>Account number</Text>
              <View style={styles.numberRow}>
                <Text style={styles.detailNumber}>{account.account_number ?? '—'}</Text>
                <Pressable accessibilityLabel="Copy account number" onPress={handleCopy} style={styles.copyButton}>
                  <Copy color={colors.primary[500]} size={15} />
                </Pressable>
              </View>
            </View>
            <Text style={styles.assignedNote}>Transfers to this account land in your Softypay wallet.</Text>
          </View>
        ) : null}

        {state === 'failed' ? (
          <View style={styles.centerColumn}>
            <View style={styles.stateIconRed}>
              <XCircle color={colors.error[500]} size={22} />
            </View>
            <Text style={styles.stateTitle}>Account creation failed.</Text>
            <Text style={styles.stateBody}>We could not assign your bank account. You can try again, or contact support if it keeps failing.</Text>
            <Pressable accessibilityRole="button" onPress={() => setVerifyOpen(true)} style={styles.refreshRow}>
              <RefreshCw color={colors.primary[500]} size={13} />
              <Text style={styles.refreshText}>Try again</Text>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={() => setNotice('Support is reachable at support@softypay.app.')}>
              <Text style={styles.supportText}>Contact support</Text>
            </Pressable>
          </View>
        ) : null}

        {state === 'unavailable' ? (
          <View style={styles.centerColumn}>
            <View style={styles.stateIconRed}>
              <Landmark color={colors.error[500]} size={22} />
            </View>
            <Text style={styles.stateTitle}>Bank account is unavailable right now.</Text>
            <Text style={styles.stateBody}>We could not reach the bank service. Check your connection, then contact support if it persists.</Text>
          </View>
        ) : null}
      </View>

      {notice ? (
        <Pressable onPress={() => setNotice('')} style={styles.notice}>
          <Banknote color={colors.primary[500]} size={15} />
          <Text style={styles.noticeText}>{notice}</Text>
          <Text style={styles.noticeDismiss}>Dismiss</Text>
        </Pressable>
      ) : null}

      <Modal animationType="slide" visible={verifyOpen} onRequestClose={() => setVerifyOpen(false)}>
        <View style={styles.modalPage}>
          <ScrollView contentContainerStyle={styles.modalContent} keyboardShouldPersistTaps="handled">
            <View style={styles.modalHeader}>
              <View style={styles.modalIcon}>
                <Building2 color={colors.primary[500]} size={18} />
              </View>
              <View style={styles.modalHeaderCopy}>
                <Text style={styles.modalTitle}>Verify your identity</Text>
                <Text style={styles.modalSubtitle}>Needed once to issue your personal Softypay bank account.</Text>
              </View>
              <Pressable accessibilityLabel="Close" onPress={() => setVerifyOpen(false)} style={styles.modalClose}>
                <XCircle color={colors.neutral[400]} size={20} />
              </Pressable>
            </View>

            <View style={styles.consentBox}>
              <ShieldCheck color={colors.success[500]} size={15} />
              <Text style={styles.consentText}>
                By continuing you allow Softypay to confirm your identity with Paystack for your dedicated virtual account. Your BVN and
                account number are sent securely and are never stored on your device or in Softypay&apos;s database.
              </Text>
            </View>

            <SearchablePicker
              label="ID type"
              onSelect={setIdType}
              options={idTypeOptions}
              placeholder="Choose ID type"
              value={idType}
            />

            {(idType === 'bvn' || idType === 'both') ? (
              <>
                <Text style={styles.fieldLabel}>Bank Verification Number (BVN)</Text>
                <View style={styles.field}>
                  <TextInput
                    accessibilityLabel="Bank Verification Number"
                    keyboardType="number-pad"
                    maxLength={11}
                    onChangeText={setBvn}
                    placeholder="11-digit BVN"
                    placeholderTextColor={colors.neutral[400]}
                    secureTextEntry
                    style={styles.input}
                    value={bvn}
                  />
                </View>
              </>
            ) : null}

            {(idType === 'nin' || idType === 'both') ? (
              <>
                <Text style={styles.fieldLabel}>National Identification Number (NIN)</Text>
                <View style={styles.field}>
                  <TextInput
                    accessibilityLabel="National Identification Number"
                    keyboardType="number-pad"
                    maxLength={11}
                    onChangeText={setNin}
                    placeholder="11-digit NIN"
                    placeholderTextColor={colors.neutral[400]}
                    secureTextEntry
                    style={styles.input}
                    value={nin}
                  />
                </View>
              </>
            ) : null}

            <Text style={styles.fieldLabel}>Bank-linked account number</Text>
            <View style={styles.field}>
              <TextInput
                accessibilityLabel="Bank account number"
                keyboardType="number-pad"
                maxLength={10}
                onChangeText={setBankAccountNumber}
                placeholder="10-digit account number"
                placeholderTextColor={colors.neutral[400]}
                style={styles.input}
                value={bankAccountNumber}
              />
            </View>

            <SearchablePicker
              label="Your bank"
              onSelect={(value) => setBankName(value)}
              options={NigerianBanks.map((bank) => ({ value: bank.name, label: bank.name, hint: `Code ${bank.code}` }))}
              placeholder="Choose your bank"
              searchPlaceholder="Search banks…"
              value={bankName}
 />

            {verifyError ? <Text style={styles.errorText}>{verifyError}</Text> : null}

            <PrimaryButton
              label="Verify and create account"
              loading={submitting}
              onPress={handleVerificationSubmit}
              style={styles.verifyButton}
            />
            <Text style={styles.modalFootnote}>
              Your dedicated account name follows Paystack&apos;s approved naming arrangement and appears exactly as the bank returns it.
            </Text>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  sectionHeader: { alignItems: 'baseline', flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12, marginTop: 27 },
  sectionTitle: { color: colors.neutral[900], fontFamily: 'System', fontSize: 16, fontWeight: '800' },
  sectionHint: { color: colors.success[500], fontFamily: 'System', fontSize: 11, fontWeight: '700' },
  card: { backgroundColor: colors.neutral[0], borderColor: colors.neutral[100], borderRadius: radii.md, borderWidth: 1, padding: 16 },
  centerRow: { alignItems: 'center', flexDirection: 'row', gap: 9, justifyContent: 'center', paddingVertical: 10 },
  centerText: { color: colors.neutral[500], fontFamily: 'System', fontSize: 12 },
  centerColumn: { alignItems: 'center', gap: 0 },
  stateIconBlue: { alignItems: 'center', backgroundColor: colors.primary[50], borderRadius: 22, height: 44, justifyContent: 'center', width: 44 },
  stateIconGreen: { alignItems: 'center', backgroundColor: colors.success[50], borderRadius: 20, height: 40, justifyContent: 'center', width: 40 },
  stateIconRed: { alignItems: 'center', backgroundColor: colors.error[50], borderRadius: 22, height: 44, justifyContent: 'center', width: 44 },
  stateTitle: { color: colors.neutral[900], fontFamily: 'System', fontSize: 14, fontWeight: '800', marginTop: 12, textAlign: 'center' },
  stateBody: { color: colors.neutral[500], fontFamily: 'System', fontSize: 11, lineHeight: 17, marginTop: 7, textAlign: 'center' },
  verifyButton: { marginTop: 15, width: '100%' },
  refreshRow: { alignItems: 'center', flexDirection: 'row', gap: 5, marginTop: 14, paddingHorizontal: 10, paddingVertical: 6 },
  refreshText: { color: colors.primary[500], fontFamily: 'System', fontSize: 11, fontWeight: '800' },
  supportText: { color: colors.neutral[500], fontFamily: 'System', fontSize: 11, fontWeight: '600', marginTop: 9, textDecorationLine: 'underline' },
  assignedRow: { alignItems: 'center', flexDirection: 'row' },
  assignedCopy: { flex: 1, marginLeft: 11 },
  assignedTitle: { color: colors.neutral[900], fontFamily: 'System', fontSize: 12, fontWeight: '800' },
  assignedBank: { color: colors.neutral[500], fontFamily: 'System', fontSize: 10, marginTop: 4 },
  activePill: { backgroundColor: colors.success[50], borderRadius: radii.pill, paddingHorizontal: 9, paddingVertical: 5 },
  activePillText: { color: colors.success[700], fontFamily: 'System', fontSize: 9, fontWeight: '800' },
  detailBlock: { borderColor: colors.neutral[100], borderTopWidth: 1, marginTop: 14, paddingTop: 13 },
  detailLabel: { color: colors.neutral[400], fontFamily: 'System', fontSize: 10, fontWeight: '700' },
  detailValue: { color: colors.neutral[900], fontFamily: 'System', fontSize: 13, fontWeight: '700', marginTop: 5 },
  numberRow: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', marginTop: 5 },
  detailNumber: { color: colors.neutral[900], fontFamily: 'System', fontSize: 17, fontWeight: '800', letterSpacing: 1.5 },
  copyButton: { alignItems: 'center', backgroundColor: colors.primary[50], borderRadius: 15, height: 30, justifyContent: 'center', width: 30 },
  assignedNote: { color: colors.neutral[500], fontFamily: 'System', fontSize: 10, lineHeight: 15, marginTop: 13 },
  notice: { alignItems: 'center', backgroundColor: colors.primary[50], borderRadius: radii.md, flexDirection: 'row', gap: 8, marginTop: 12, paddingHorizontal: 12, paddingVertical: 11 },
  noticeText: { color: colors.primary[700], flex: 1, fontFamily: 'System', fontSize: 11, fontWeight: '600' },
  noticeDismiss: { color: colors.primary[500], fontFamily: 'System', fontSize: 10, fontWeight: '800' },
  modalPage: { backgroundColor: colors.neutral[50], flex: 1 },
  modalContent: { flexGrow: 1, paddingHorizontal: 20, paddingTop: 24 },
  modalHeader: { alignItems: 'flex-start', flexDirection: 'row', gap: 12 },
  modalIcon: { alignItems: 'center', backgroundColor: colors.primary[50], borderRadius: 12, height: 38, justifyContent: 'center', width: 38 },
  modalHeaderCopy: { flex: 1 },
  modalTitle: { color: colors.neutral[900], fontFamily: 'System', fontSize: 18, fontWeight: '800' },
  modalSubtitle: { color: colors.neutral[500], fontFamily: 'System', fontSize: 12, lineHeight: 18, marginTop: 4 },
  modalClose: { padding: 2 },
  consentBox: { alignItems: 'flex-start', backgroundColor: colors.neutral[0], borderColor: colors.neutral[100], borderRadius: radii.md, borderWidth: 1, flexDirection: 'row', gap: 9, marginTop: 20, padding: 13 },
  consentText: { color: colors.neutral[700], flex: 1, fontFamily: 'System', fontSize: 11, lineHeight: 16 },
  fieldLabel: { color: colors.neutral[700], fontFamily: 'System', fontSize: 11, fontWeight: '700', marginBottom: 8, marginTop: 18 },
  field: { alignItems: 'center', backgroundColor: colors.neutral[0], borderColor: colors.neutral[100], borderRadius: radii.md, borderWidth: 1, flexDirection: 'row', minHeight: 55, paddingHorizontal: 14 },
  input: { color: colors.neutral[900], flex: 1, fontFamily: 'System', fontSize: 14, minHeight: 50 },
  errorText: { backgroundColor: colors.error[50], borderRadius: 10, color: colors.error[700], fontFamily: 'System', fontSize: 12, lineHeight: 18, marginTop: 16, paddingHorizontal: 12, paddingVertical: 10 },
  modalFootnote: { color: colors.neutral[400], fontFamily: 'System', fontSize: 10, lineHeight: 15, marginTop: 13, paddingBottom: 30, textAlign: 'center' },
});
