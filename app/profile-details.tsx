import { useEffect, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, BadgeCheck, Camera, Mail, MapPin, Phone, UserRound } from 'lucide-react-native';
import { colors, radii } from '@/constants/theme';
import { PrimaryButton } from '@/components/PrimaryButton';
import { SearchablePicker } from '@/components/SearchablePicker';
import { fetchOwnProfile, formatNaira, fetchOwnWallet, initialsFor, type SoftypayProfile } from '@/lib/profile';
import { fetchVirtualAccount } from '@/lib/bankAccount';
import { updateProfileDetails } from '@/lib/money';

const genderOptions = [
  { value: 'female', label: 'Female' },
  { value: 'male', label: 'Male' },
];

export default function ProfileDetailsScreen() {
  const [profile, setProfile] = useState<SoftypayProfile | null>(null);
  const [accountNumber, setAccountNumber] = useState('…');
  const [balance, setBalance] = useState<number | null>(null);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [gender, setGender] = useState<string | null>(null);
  const [dob, setDob] = useState('');
  const [address, setAddress] = useState('');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const insets = useSafeAreaInsets();

  useEffect(() => {
    void fetchOwnProfile().then((result) => {
      if (!result) return;
      setProfile(result);
      setFirstName(result.first_name ?? '');
      setLastName(result.last_name ?? '');
      setPhone(result.phone ?? '');
      setGender(result.gender || null);
      setDob(result.date_of_birth ?? '');
      setAddress(result.address ?? '');
    });
    void fetchOwnWallet().then((wallet) => setBalance(wallet ? wallet.balance : 0));
    void fetchVirtualAccount().then((result) => {
      const assigned = result?.virtualAccount;
      if (assigned?.account_number && assigned.assignment_status === 'assigned') setAccountNumber(assigned.account_number);
      else setAccountNumber('Not created yet');
    });
  }, []);

  const handleSave = async () => {
    setError('');
    if (!firstName.trim()) { setError('Enter your first name.'); return; }
    if (phone.trim() && !/^\d{11}$/.test(phone.trim())) { setError('Enter your 11-digit phone number.'); return; }
    if (dob.trim() && !/^\d{4}-\d{2}-\d{2}$/.test(dob.trim())) { setError('Enter your date of birth as YYYY-MM-DD.'); return; }
    setSaving(true);
    const result = await updateProfileDetails({
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      phone: phone.trim() || null,
      gender: gender ?? null,
      dateOfBirth: dob.trim() || null,
      address: address.trim() || null,
    });
    setSaving(false);
    if (!result.ok) { setError(result.error); return; }
    setNotice('Your details are saved.');
    setTimeout(() => setNotice(''), 2400);
  };

  const initials = initialsFor(firstName, lastName, profile?.email ?? '');

  return (
    <View style={styles.page}>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 14 }]} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Pressable accessibilityLabel="Go back" onPress={() => router.back()} style={styles.back}><ArrowLeft color={colors.neutral[900]} size={21} /></Pressable>
          <Text style={styles.title}>My profile</Text>
        </View>

        <View style={styles.avatarSection}>
          <View style={styles.avatar}>
            {profile?.avatar_url ? (
              <Image source={{ uri: profile.avatar_url }} style={styles.avatarImage} />
            ) : (
              <Text style={styles.avatarText}>{initials}</Text>
            )}
            <View style={styles.cameraBadge}><Camera color={colors.neutral[0]} size={13} /></View>
          </View>
          <Text style={styles.avatarNote}>Profile picture, account number and personal details</Text>
        </View>

        <View style={styles.summaryCard}>
          <View style={styles.summaryRow}><UserRound color={colors.primary[500]} size={16} /><Text style={styles.summaryLabel}>Account number</Text><Text style={styles.summaryValue}>{accountNumber}</Text></View>
          <View style={styles.summaryRow}><BadgeCheck color={colors.primary[500]} size={16} /><Text style={styles.summaryLabel}>Wallet balance</Text><Text style={styles.summaryValue}>{balance === null ? '…' : formatNaira(balance)}</Text></View>
          <View style={styles.summaryRow}><Mail color={colors.primary[500]} size={16} /><Text style={styles.summaryLabel}>Email</Text><Text style={[styles.summaryValue, styles.summarySmall]} numberOfLines={1}>{profile?.email ?? '—'}</Text></View>
        </View>

        <Text style={styles.label}>First name</Text>
        <View style={styles.field}><TextInput onChangeText={setFirstName} placeholder="First name" placeholderTextColor={colors.neutral[400]} style={styles.input} value={firstName} /></View>

        <Text style={styles.label}>Last name</Text>
        <View style={styles.field}><TextInput onChangeText={setLastName} placeholder="Last name" placeholderTextColor={colors.neutral[400]} style={styles.input} value={lastName} /></View>

        <Text style={styles.label}>Phone number</Text>
        <View style={styles.field}><Phone color={colors.neutral[400]} size={17} /><TextInput keyboardType="phone-pad" maxLength={11} onChangeText={setPhone} placeholder="11-digit number" placeholderTextColor={colors.neutral[400]} style={styles.input} value={phone} /></View>

        <SearchablePicker label="Gender" onSelect={setGender} options={genderOptions} placeholder="Choose gender" value={gender} />

        <Text style={styles.label}>Date of birth</Text>
        <View style={styles.field}><TextInput autoCapitalize="none" onChangeText={setDob} placeholder="YYYY-MM-DD" placeholderTextColor={colors.neutral[400]} style={styles.input} value={dob} /></View>

        <Text style={styles.label}>Address</Text>
        <View style={[styles.field, styles.addressField]}><MapPin color={colors.neutral[400]} size={17} /><TextInput multiline onChangeText={setAddress} placeholder="House number, street, city, state" placeholderTextColor={colors.neutral[400]} style={[styles.input, styles.addressInput]} value={address} /></View>

        {error ? <Text style={styles.errorText}>{error}</Text> : null}
        {notice ? <Text style={styles.noticeText}>{notice}</Text> : null}

        <PrimaryButton label={saving ? 'Saving…' : 'Save changes'} loading={saving} onPress={() => void handleSave()} style={styles.saveButton} />
        <View style={{ height: 34 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { backgroundColor: colors.neutral[50], flex: 1 },
  content: { paddingHorizontal: 20, paddingBottom: 40 },
  header: { alignItems: 'center', flexDirection: 'row', gap: 14 },
  back: { alignItems: 'center', height: 40, justifyContent: 'center', width: 26 },
  title: { color: colors.neutral[900], fontFamily: 'System', fontSize: 25, fontWeight: '500' },
  avatarSection: { alignItems: 'center', marginTop: 22 },
  avatar: { alignItems: 'center', backgroundColor: colors.primary[100], borderRadius: 52, height: 104, justifyContent: 'center', position: 'relative', width: 104 },
  avatarImage: { borderRadius: 52, height: 104, width: 104 },
  avatarText: { color: colors.primary[700], fontFamily: 'System', fontSize: 32, fontWeight: '800' },
  cameraBadge: { alignItems: 'center', backgroundColor: colors.primary[500], borderColor: colors.neutral[0], borderRadius: 15, borderWidth: 2, bottom: 2, height: 30, justifyContent: 'center', position: 'absolute', right: 2, width: 30 },
  avatarNote: { color: colors.neutral[500], fontFamily: 'System', fontSize: 11, marginTop: 10, textAlign: 'center' },
  summaryCard: { backgroundColor: colors.neutral[0], borderColor: colors.neutral[100], borderRadius: radii.md, borderWidth: 1, marginTop: 18, paddingHorizontal: 14 },
  summaryRow: { alignItems: 'center', borderBottomColor: colors.neutral[100], borderBottomWidth: 1, flexDirection: 'row', gap: 9, minHeight: 54 },
  summaryLabel: { color: colors.neutral[500], flex: 1, fontFamily: 'System', fontSize: 11, fontWeight: '700' },
  summaryValue: { color: colors.neutral[900], fontFamily: 'System', fontSize: 12, fontWeight: '800', maxWidth: '55%' },
  summarySmall: { fontSize: 11, textAlign: 'right' },
  label: { color: colors.neutral[700], fontFamily: 'System', fontSize: 12, fontWeight: '700', marginBottom: 8, marginTop: 18 },
  field: { alignItems: 'center', backgroundColor: colors.neutral[0], borderColor: colors.neutral[100], borderRadius: radii.md, borderWidth: 1, flexDirection: 'row', gap: 9, minHeight: 55, paddingHorizontal: 14 },
  addressField: { alignItems: 'flex-start', paddingVertical: 12 },
  input: { color: colors.neutral[900], flex: 1, fontFamily: 'System', fontSize: 14 },
  addressInput: { minHeight: 54, textAlignVertical: 'top' },
  errorText: { color: colors.error[600], fontFamily: 'System', fontSize: 12, fontWeight: '700', marginTop: 14 },
  noticeText: { color: colors.success[700], fontFamily: 'System', fontSize: 12, fontWeight: '700', marginTop: 14 },
  saveButton: { marginTop: 22 },
});
