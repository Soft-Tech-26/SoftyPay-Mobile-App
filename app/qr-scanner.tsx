import { useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { CameraView, useCameraPermissions, type BarcodeScanningResult } from 'expo-camera';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, CheckCircle2, Flashlight, ShieldCheck, X } from 'lucide-react-native';
import { colors, radii } from '@/constants/theme';
import { parseRecipientFromQr } from '@/lib/qr';

type ScanBounds = { x: number; y: number; width: number; height: number };

function readBounds(result: BarcodeScanningResult): ScanBounds | null {
  const bounds = result.bounds;
  if (!bounds || !bounds.origin || !bounds.size) return null;
  return { x: bounds.origin.x, y: bounds.origin.y, width: bounds.size.width, height: bounds.size.height };
}

export default function QrScannerScreen() {
  const [permission, requestPermission] = useCameraPermissions();
  const [torchOn, setTorchOn] = useState(false);
  const [scanBounds, setScanBounds] = useState<ScanBounds | null>(null);
  const [error, setError] = useState('');
  const locked = useRef(false);
  const insets = useSafeAreaInsets();

  const handleBarcodeScanned = (result: BarcodeScanningResult) => {
    if (locked.current) return;
    setScanBounds(readBounds(result));
    const recipient = parseRecipientFromQr(result.data);
    if (!recipient) {
      locked.current = true;
      setError('This is not a Softypay recipient code. Scan the recipient QR from their Softypay app.');
      setTimeout(() => {
        locked.current = false;
        setError('');
        setScanBounds(null);
      }, 1800);
      return;
    }
    locked.current = true;
    router.replace({ pathname: '/send-money', params: { recipient } });
  };

  if (!permission) {
    return <View style={styles.center}><ActivityIndicator color={colors.primary[500]} /><Text style={styles.centerText}>Preparing the camera…</Text></View>;
  }

  if (!permission.granted) {
    return (
      <View style={[styles.permissionPage, { paddingTop: insets.top + 24 }]}>
        <Pressable accessibilityLabel="Go back" onPress={() => router.back()} style={styles.backButton}><ArrowLeft color={colors.neutral[900]} size={22} /></Pressable>
        <View style={styles.permissionContent}><View style={styles.permissionIcon}><Flashlight color={colors.primary[500]} size={28} /></View><Text style={styles.permissionTitle}>Camera access needed</Text><Text style={styles.permissionBody}>Allow Softypay to use your camera so you can scan another user&apos;s payment code.</Text><Pressable onPress={requestPermission} style={styles.primaryButton}><Text style={styles.primaryButtonText}>Allow camera</Text></Pressable><Pressable onPress={() => router.back()} style={styles.secondaryButton}><Text style={styles.secondaryButtonText}>Enter recipient manually</Text></Pressable></View>
      </View>
    );
  }

  return (
    <View style={styles.page}>
      <CameraView barcodeScannerSettings={{ barcodeTypes: ['qr'] }} enableTorch={torchOn} facing="back" onBarcodeScanned={handleBarcodeScanned} style={StyleSheet.absoluteFill} />
      <View pointerEvents="none" style={styles.dimOverlay} />
      <View style={[styles.topBar, { paddingTop: insets.top + 14 }]}><Pressable accessibilityLabel="Close scanner" onPress={() => router.back()} style={styles.iconButton}><X color={colors.neutral[0]} size={21} /></Pressable><View style={styles.topCopy}><Text style={styles.topTitle}>Scan recipient QR</Text><Text style={styles.topSubtitle}>Place the code anywhere inside the camera view</Text></View><Pressable accessibilityLabel={torchOn ? 'Turn flashlight off' : 'Turn flashlight on'} onPress={() => setTorchOn((value) => !value)} style={styles.iconButton}><Flashlight color={torchOn ? colors.warning[500] : colors.neutral[0]} size={20} /></Pressable></View>
      <View pointerEvents="none" style={styles.scanArea}><View style={[styles.staticFrame, scanBounds ? styles.frameHidden : null]}>{([styles.topLeft, styles.topRight, styles.bottomLeft, styles.bottomRight] as const).map((cornerStyle) => <View key={cornerStyle.toString()} style={[styles.corner, cornerStyle]} />)}</View>{scanBounds ? <View style={[styles.detectedFrame, { left: scanBounds.x, top: scanBounds.y, width: scanBounds.width, height: scanBounds.height }]}><View style={[styles.corner, styles.topLeft]} /><View style={[styles.corner, styles.topRight]} /><View style={[styles.corner, styles.bottomLeft]} /><View style={[styles.corner, styles.bottomRight]} /></View> : null}</View>
      <View style={[styles.bottomPanel, { paddingBottom: insets.bottom + 24 }]}><View style={styles.statusPill}>{error ? <X color={colors.error[500]} size={15} /> : <CheckCircle2 color={colors.success[500]} size={15} />}<Text style={[styles.statusText, error ? styles.statusError : null]}>{error || 'Scanning for a Softypay code'}</Text></View><View style={styles.safeRow}><ShieldCheck color={colors.success[500]} size={16} /><Text style={styles.safeText}>The recipient is checked before you send money.</Text></View></View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { backgroundColor: '#07162E', flex: 1 },
  center: { alignItems: 'center', backgroundColor: colors.neutral[50], flex: 1, gap: 10, justifyContent: 'center' },
  centerText: { color: colors.neutral[700], fontFamily: 'System', fontSize: 13 },
  permissionPage: { backgroundColor: colors.neutral[50], flex: 1, paddingHorizontal: 20 },
  backButton: { alignItems: 'center', backgroundColor: colors.neutral[0], borderRadius: 20, height: 40, justifyContent: 'center', width: 40 },
  permissionContent: { alignItems: 'center', flex: 1, justifyContent: 'center', paddingBottom: 80 },
  permissionIcon: { alignItems: 'center', backgroundColor: colors.primary[50], borderRadius: 34, height: 68, justifyContent: 'center', width: 68 },
  permissionTitle: { color: colors.neutral[900], fontFamily: 'System', fontSize: 23, fontWeight: '800', marginTop: 18 },
  permissionBody: { color: colors.neutral[500], fontFamily: 'System', fontSize: 13, lineHeight: 20, marginTop: 9, maxWidth: 310, textAlign: 'center' },
  primaryButton: { alignItems: 'center', backgroundColor: colors.primary[500], borderRadius: radii.pill, marginTop: 25, minHeight: 52, justifyContent: 'center', paddingHorizontal: 26 },
  primaryButtonText: { color: colors.neutral[0], fontFamily: 'System', fontSize: 13, fontWeight: '800' },
  secondaryButton: { padding: 16 },
  secondaryButtonText: { color: colors.primary[500], fontFamily: 'System', fontSize: 12, fontWeight: '800' },
  dimOverlay: { backgroundColor: 'rgba(0,0,0,0.28)', bottom: 0, left: 0, position: 'absolute', right: 0, top: 0 },
  topBar: { alignItems: 'center', flexDirection: 'row', gap: 12, paddingHorizontal: 18 },
  iconButton: { alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.35)', borderColor: 'rgba(255,255,255,0.24)', borderRadius: 20, borderWidth: 1, height: 40, justifyContent: 'center', width: 40 },
  topCopy: { flex: 1 },
  topTitle: { color: colors.neutral[0], fontFamily: 'System', fontSize: 17, fontWeight: '800' },
  topSubtitle: { color: 'rgba(255,255,255,0.72)', fontFamily: 'System', fontSize: 10, marginTop: 3 },
  scanArea: { alignItems: 'center', flex: 1, justifyContent: 'center' },
  staticFrame: { height: 250, position: 'relative', width: 250 },
  frameHidden: { opacity: 0 },
  detectedFrame: { position: 'absolute' },
  corner: { borderColor: colors.secondary[400], height: 31, position: 'absolute', width: 31 },
  topLeft: { borderLeftWidth: 3, borderTopWidth: 3, left: 0, top: 0 },
  topRight: { borderRightWidth: 3, borderTopWidth: 3, right: 0, top: 0 },
  bottomLeft: { borderBottomWidth: 3, borderLeftWidth: 3, bottom: 0, left: 0 },
  bottomRight: { borderBottomWidth: 3, borderRightWidth: 3, bottom: 0, right: 0 },
  bottomPanel: { alignItems: 'center', paddingHorizontal: 20 },
  statusPill: { alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.42)', borderRadius: radii.pill, flexDirection: 'row', gap: 7, maxWidth: '100%', paddingHorizontal: 13, paddingVertical: 9 },
  statusText: { color: colors.neutral[0], fontFamily: 'System', fontSize: 11, fontWeight: '700' },
  statusError: { color: '#FFD1D1' },
  safeRow: { alignItems: 'center', flexDirection: 'row', gap: 6, marginTop: 15 },
  safeText: { color: 'rgba(255,255,255,0.72)', fontFamily: 'System', fontSize: 10 },
});
