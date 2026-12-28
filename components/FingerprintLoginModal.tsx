import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Modal } from 'react-native';
import { Fingerprint, X } from 'lucide-react-native';
import { colors, radii } from '@/constants/theme';

type FingerprintLoginModalProps = {
  visible: boolean;
  onAuthenticated: () => void;
  onClose: () => void;
};

/*
Opay-style fingerprint login sheet: "Log in with your fingerprint" with a
Cancel (X) button, plus a fallback to the normal email + password form.
*/
export function FingerprintLoginModal({ visible, onAuthenticated, onClose }: FingerprintLoginModalProps) {
  if (!visible) return null;

  return (
    <Modal animationType="slide" transparent visible onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable accessibilityLabel="Cancel fingerprint login" onPress={onClose} style={styles.closeButton}>
          <X color={colors.neutral[500]} size={22} />
        </Pressable>
        <View style={styles.sheet}>
          <View style={styles.iconWrap}>
            <Fingerprint color={colors.primary[500]} size={52} strokeWidth={1.6} />
          </View>
          <Text style={styles.title}>Log in with your fingerprint</Text>
          <Text style={styles.body}>Touch the fingerprint sensor to open your Softypay account instantly.</Text>
          <Pressable accessibilityRole="button" onPress={onAuthenticated} style={styles.scanButton}>
            <Text style={styles.scanButtonText}>Scan fingerprint now</Text>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={onClose} style={styles.passwordButton}>
            <Text style={styles.passwordButtonText}>Log in with email and password instead</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { backgroundColor: 'rgba(15,23,42,0.6)', flex: 1, justifyContent: 'flex-end' },
  closeButton: { alignItems: 'center', alignSelf: 'flex-end', backgroundColor: colors.neutral[0], borderRadius: 21, height: 42, justifyContent: 'center', margin: 16, width: 42 },
  sheet: { backgroundColor: colors.neutral[0], borderTopLeftRadius: radii.xl, borderTopRightRadius: radii.xl, paddingHorizontal: 24, paddingTop: 30, paddingBottom: 40 },
  iconWrap: { alignItems: 'center', alignSelf: 'center', backgroundColor: colors.primary[50], borderRadius: 44, height: 88, justifyContent: 'center', width: 88 },
  title: { color: colors.neutral[900], fontFamily: 'System', fontSize: 18, fontWeight: '800', marginTop: 18, textAlign: 'center' },
  body: { color: colors.neutral[500], fontFamily: 'System', fontSize: 12, lineHeight: 18, marginTop: 8, textAlign: 'center' },
  scanButton: { alignItems: 'center', backgroundColor: colors.primary[500], borderRadius: radii.md, marginTop: 22, paddingVertical: 15 },
  scanButtonText: { color: colors.neutral[0], fontFamily: 'System', fontSize: 14, fontWeight: '800' },
  passwordButton: { alignItems: 'center', marginTop: 12, paddingVertical: 11 },
  passwordButtonText: { color: colors.primary[500], fontFamily: 'System', fontSize: 12, fontWeight: '800' },
});
