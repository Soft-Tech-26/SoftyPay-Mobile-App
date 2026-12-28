import { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Fingerprint, ShieldCheck } from 'lucide-react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { colors, radii } from '@/constants/theme';
import { PrimaryButton } from '@/components/PrimaryButton';
import { createBiometricUnlockToken, declineBiometricsPermanently, getBiometricSupport, showBiometricPrompt } from '@/lib/biometric';

type BiometricPromptCardProps = {
  userId: string;
  onFinished: (outcome: 'enabled' | 'later' | 'never') => void;
};

export function BiometricPromptCard({ userId, onFinished }: BiometricPromptCardProps) {
  const [supported, setSupported] = useState(false);
  const [enabling, setEnabling] = useState(false);
  const opacity = useSharedValue(0);
  const translateY = useSharedValue(24);

  useEffect(() => {
    opacity.value = withTiming(1, { duration: 320 });
    translateY.value = withTiming(0, { duration: 320, easing: Easing.out(Easing.cubic) });
  }, [opacity, translateY]);

  const cardStyle = useAnimatedStyle(() => ({ opacity: opacity.value, transform: [{ translateY: translateY.value }] }));

  useEffect(() => {
    getBiometricSupport().then((support) => {
      if (!support.available) onFinished('later');
      else setSupported(true);
    });
  }, []);

  const handleEnable = async () => {
    setEnabling(true);
    const succeeded = await showBiometricPrompt('Enable Softypay fingerprint login');
    setEnabling(false);
    if (succeeded) await createBiometricUnlockToken();
    onFinished(succeeded ? 'enabled' : 'later');
  };

  const handleNever = async () => {
    await declineBiometricsPermanently(userId);
    onFinished('never');
  };

  if (!supported) return null;

  return (
    <Modal animationType="fade" transparent visible onRequestClose={() => onFinished('later')}>
      <View style={styles.backdrop}>
        <Animated.View style={[styles.card, cardStyle]}>
          <View style={styles.iconWrap}>
            <Fingerprint color={colors.primary[500]} size={30} />
          </View>
          <Text style={styles.title}>Enable fingerprint login?</Text>
          <Text style={styles.body}>
            Use your phone&apos;s fingerprint or face unlock to open Softypay instantly next time. Your fingerprint never
            leaves this phone.
          </Text>
          <PrimaryButton label={enabling ? 'Waiting for fingerprint…' : 'Enable fingerprint login'} onPress={handleEnable} style={styles.enableButton} />
          <View style={styles.secondaryRow}>
            <Pressable accessibilityRole="button" onPress={() => onFinished('later')} style={styles.secondaryButton}>
              <Text style={styles.secondaryText}>Not now</Text>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={handleNever} style={styles.secondaryButton}>
              <Text style={styles.secondaryMutedText}>Don&apos;t show again</Text>
            </Pressable>
          </View>
          <View style={styles.safeRow}>
            <ShieldCheck color={colors.success[500]} size={13} />
            <Text style={styles.safeText}>Secured by your phone&apos;s own lock screen.</Text>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { alignItems: 'center', backgroundColor: 'rgba(15,23,42,0.55)', flex: 1, justifyContent: 'center', padding: 24 },
  card: { backgroundColor: colors.neutral[0], borderRadius: radii.lg, maxWidth: 360, padding: 22, width: '100%' },
  iconWrap: { alignItems: 'center', alignSelf: 'center', backgroundColor: colors.primary[50], borderRadius: 30, height: 60, justifyContent: 'center', width: 60 },
  title: { color: colors.neutral[900], fontFamily: 'System', fontSize: 17, fontWeight: '800', marginTop: 14, textAlign: 'center' },
  body: { color: colors.neutral[500], fontFamily: 'System', fontSize: 12, lineHeight: 18, marginTop: 8, textAlign: 'center' },
  enableButton: { marginTop: 18 },
  secondaryRow: { flexDirection: 'row', gap: 10, marginTop: 11 },
  secondaryButton: { alignItems: 'center', borderColor: colors.neutral[200], borderRadius: radii.md, borderWidth: 1, flex: 1, paddingVertical: 11 },
  secondaryText: { color: colors.primary[500], fontFamily: 'System', fontSize: 12, fontWeight: '800' },
  secondaryMutedText: { color: colors.neutral[500], fontFamily: 'System', fontSize: 12, fontWeight: '700' },
  safeRow: { alignItems: 'center', flexDirection: 'row', gap: 5, justifyContent: 'center', marginTop: 14 },
  safeText: { color: colors.neutral[400], fontFamily: 'System', fontSize: 10 },
});
