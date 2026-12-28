import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Check, Flashlight, Image as ImageIcon, Keyboard, RotateCcw, ScanLine, ShieldCheck, UserRound, X } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, radii } from '@/constants/theme';
import { PrimaryButton } from '@/components/PrimaryButton';

export default function ScanScreen() {
  const [flashOn, setFlashOn] = useState(false);
  const [scanned, setScanned] = useState(false);
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.page}>
      <View style={[styles.header, { marginTop: insets.top + 18 }]}><View><Text style={styles.eyebrow}>QUICK PAYMENTS</Text><Text style={styles.title}>Scan & Pay</Text></View><Pressable onPress={() => setScanned(false)} style={styles.close}><X color={colors.neutral[900]} size={20} /></Pressable></View>
      {!scanned ? <>
        <View style={styles.cameraCard}>
          <LinearGradient colors={['#182D55', '#08152E']} style={StyleSheet.absoluteFill} />
          <View style={styles.cameraTop}><View style={styles.livePill}><View style={styles.liveDot} /><Text style={styles.liveText}>READY TO SCAN</Text></View><Pressable onPress={() => setFlashOn((value) => !value)} style={styles.cameraControl}><Flashlight color={flashOn ? colors.warning[500] : colors.neutral[0]} size={19} /></Pressable></View>
          <View style={styles.scannerFrame}><View style={[styles.corner, styles.cornerTopLeft]} /><View style={[styles.corner, styles.cornerTopRight]} /><View style={[styles.corner, styles.cornerBottomLeft]} /><View style={[styles.corner, styles.cornerBottomRight]} /><View style={styles.scanLine} /><ScanLine color="rgba(255,255,255,0.17)" size={94} strokeWidth={1} /></View>
          <Text style={styles.cameraHint}>Align a Softypay QR code inside the frame</Text>
          <View style={styles.cameraBottom}><View style={styles.bottomTool}><ImageIcon color={colors.neutral[0]} size={18} /><Text style={styles.bottomToolText}>Gallery</Text></View><View style={styles.bottomTool}><Keyboard color={colors.neutral[0]} size={18} /><Text style={styles.bottomToolText}>Enter ID</Text></View><View style={styles.bottomTool}><RotateCcw color={colors.neutral[0]} size={18} /><Text style={styles.bottomToolText}>Flip</Text></View></View>
        </View>
        <View style={styles.securityNote}><ShieldCheck color={colors.success[500]} size={18} /><Text style={styles.securityCopy}><Text style={styles.securityStrong}>Secure by design. </Text>We verify every recipient before you pay.</Text></View>
        <PrimaryButton label="Open camera scanner" icon={<ScanLine color={colors.neutral[0]} size={18} />} onPress={() => router.push('/qr-scanner' as never)} style={styles.demoButton} />
      </> : <View style={styles.resultWrap}><View style={styles.successIcon}><Check color={colors.neutral[0]} size={30} strokeWidth={3} /></View><Text style={styles.resultTitle}>Recipient verified</Text><Text style={styles.resultSubtitle}>You are about to pay a verified Softypay wallet.</Text><View style={styles.recipientCard}><View style={styles.recipientAvatar}><UserRound color={colors.primary[500]} size={22} /></View><View style={styles.recipientCopy}><Text style={styles.recipientName}>John Driver</Text><Text style={styles.recipientId}>SP-4F9D22 · Verified wallet</Text></View><ShieldCheck color={colors.success[500]} size={20} /></View><View style={styles.amountCard}><Text style={styles.amountLabel}>Amount to pay</Text><Text style={styles.amountValue}>₦500.00</Text><Text style={styles.amountHint}>You can change this before confirming.</Text></View><PrimaryButton label="Continue to payment" onPress={() => setScanned(false)} style={styles.fullButton} /><Pressable onPress={() => setScanned(false)} style={styles.cancel}><Text style={styles.cancelText}>Scan a different code</Text></Pressable></View>}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { backgroundColor: colors.neutral[50], flex: 1, paddingHorizontal: 20, paddingTop: 21 },
  header: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', marginBottom: 25 },
  eyebrow: { color: colors.primary[500], fontFamily: 'System', fontSize: 10, fontWeight: '800', letterSpacing: 1.2 },
  title: { color: colors.neutral[900], fontFamily: 'System', fontSize: 30, fontWeight: '800', letterSpacing: -1.1, marginTop: 5 },
  close: { alignItems: 'center', backgroundColor: colors.neutral[0], borderRadius: 20, height: 40, justifyContent: 'center', width: 40 },
  cameraCard: { borderRadius: radii.xl, height: 475, overflow: 'hidden', padding: 20, position: 'relative' },
  cameraTop: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  livePill: { alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: radii.pill, flexDirection: 'row', gap: 7, paddingHorizontal: 11, paddingVertical: 8 },
  liveDot: { backgroundColor: colors.success[500], borderRadius: 5, height: 8, width: 8 },
  liveText: { color: colors.neutral[0], fontFamily: 'System', fontSize: 9, fontWeight: '800', letterSpacing: 1 },
  cameraControl: { alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: 20, height: 39, justifyContent: 'center', width: 39 },
  scannerFrame: { alignItems: 'center', alignSelf: 'center', height: 218, justifyContent: 'center', marginTop: 39, position: 'relative', width: 218 },
  corner: { borderColor: colors.secondary[400], height: 30, position: 'absolute', width: 30 },
  cornerTopLeft: { borderLeftWidth: 3, borderTopWidth: 3, left: 0, top: 0 },
  cornerTopRight: { borderRightWidth: 3, borderTopWidth: 3, right: 0, top: 0 },
  cornerBottomLeft: { borderBottomWidth: 3, borderLeftWidth: 3, bottom: 0, left: 0 },
  cornerBottomRight: { borderBottomWidth: 3, borderRightWidth: 3, bottom: 0, right: 0 },
  scanLine: { backgroundColor: colors.secondary[400], height: 2, left: 9, opacity: 0.9, position: 'absolute', right: 9, top: '50%' },
  cameraHint: { color: 'rgba(255,255,255,0.75)', fontFamily: 'System', fontSize: 12, marginTop: 28, textAlign: 'center' },
  cameraBottom: { bottom: 23, flexDirection: 'row', justifyContent: 'space-around', left: 18, position: 'absolute', right: 18 },
  bottomTool: { alignItems: 'center', gap: 6, minWidth: 56 },
  bottomToolText: { color: 'rgba(255,255,255,0.78)', fontFamily: 'System', fontSize: 10 },
  securityNote: { alignItems: 'flex-start', backgroundColor: colors.success[50], borderRadius: radii.md, flexDirection: 'row', gap: 9, marginTop: 18, padding: 13 },
  securityCopy: { color: colors.success[700], flex: 1, fontFamily: 'System', fontSize: 11, lineHeight: 17 },
  securityStrong: { fontWeight: '800' },
  demoButton: { marginTop: 16 },
  resultWrap: { alignItems: 'center', flex: 1, paddingTop: 42 },
  successIcon: { alignItems: 'center', backgroundColor: colors.success[500], borderRadius: 34, height: 68, justifyContent: 'center', width: 68 },
  resultTitle: { color: colors.neutral[900], fontFamily: 'System', fontSize: 24, fontWeight: '800', marginTop: 20 },
  resultSubtitle: { color: colors.neutral[500], fontFamily: 'System', fontSize: 13, lineHeight: 20, marginTop: 8, maxWidth: 280, textAlign: 'center' },
  recipientCard: { alignItems: 'center', backgroundColor: colors.neutral[0], borderColor: colors.neutral[100], borderRadius: radii.md, borderWidth: 1, flexDirection: 'row', marginTop: 30, padding: 14, width: '100%' },
  recipientAvatar: { alignItems: 'center', backgroundColor: colors.primary[50], borderRadius: 23, height: 46, justifyContent: 'center', width: 46 },
  recipientCopy: { flex: 1, marginLeft: 11 },
  recipientName: { color: colors.neutral[900], fontFamily: 'System', fontSize: 14, fontWeight: '800' },
  recipientId: { color: colors.neutral[500], fontFamily: 'System', fontSize: 10, marginTop: 5 },
  amountCard: { alignItems: 'center', backgroundColor: colors.primary[50], borderRadius: radii.md, marginTop: 14, padding: 23, width: '100%' },
  amountLabel: { color: colors.neutral[500], fontFamily: 'System', fontSize: 11 },
  amountValue: { color: colors.primary[600], fontFamily: 'System', fontSize: 33, fontWeight: '800', letterSpacing: -1, marginTop: 8 },
  amountHint: { color: colors.neutral[500], fontFamily: 'System', fontSize: 10, marginTop: 5 },
  fullButton: { marginTop: 18, width: '100%' },
  cancel: { paddingVertical: 18 },
  cancelText: { color: colors.primary[500], fontFamily: 'System', fontSize: 12, fontWeight: '800' },
});
