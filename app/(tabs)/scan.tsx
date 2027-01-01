import { useState } from 'react';
import { ActivityIndicator, Modal, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowRight, Check, Flashlight, Image as ImageIcon, Keyboard, QrCode, RotateCcw, ScanLine, ShieldCheck, X } from 'lucide-react-native';
import jsQR from 'jsqr';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, radii } from '@/constants/theme';
import { PrimaryButton } from '@/components/PrimaryButton';
import { parseRecipientFromQr } from '@/lib/qr';

export default function ScanScreen() {
  const [flashOn, setFlashOn] = useState(false);
  const [facing, setFacing] = useState<'front' | 'back'>('back');
  const [cameraOpen, setCameraOpen] = useState(false);
  const [scanned, setScanned] = useState(false);
  const [recipient, setRecipient] = useState('');
  const [recipientName, setRecipientName] = useState('Verified Softypay wallet');
  const [idOpen, setIdOpen] = useState(false);
  const [idValue, setIdValue] = useState('');
  const [idError, setIdError] = useState('');
  const [decoding, setDecoding] = useState(false);
  const [decodeNote, setDecodeNote] = useState('');
  const insets = useSafeAreaInsets();

  const goPay = (target: string) => {
    setCameraOpen(false);
    router.push({ pathname: '/send-money', params: { recipient: target } });
  };

  const handleScanned = (data: string) => {
    const found = parseRecipientFromQr(data);
    if (!found) {
      setDecodeNote('That code is not a Softypay payment code.');
      setTimeout(() => setDecodeNote(''), 2400);
      return;
    }
    setRecipient(found);
    setRecipientName('Softypay wallet');
    setScanned(true);
  };

  const pickFromGallery = async () => {
    if (Platform.OS === 'web') {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'image/*';
      input.onchange = () => {
        const file = input.files?.[0];
        if (!file) return;
        setDecoding(true);
        const reader = new FileReader();
        reader.onload = () => {
          const image = new Image();
          image.onload = () => {
            const canvas = document.createElement('canvas');
            canvas.width = image.naturalWidth;
            canvas.height = image.naturalHeight;
            const context = canvas.getContext('2d');
            if (!context) { setDecoding(false); setDecodeNote('Could not read that image.'); return; }
            context.drawImage(image, 0, 0);
            const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
            const code = jsQR(imageData.data, imageData.width, imageData.height);
            setDecoding(false);
            if (code?.data) handleScanned(code.data);
            else setDecodeNote('No QR code found in that photo.');
          };
          image.onerror = () => { setDecoding(false); setDecodeNote('Could not read that image.'); };
          image.src = String(reader.result);
        };
        reader.readAsDataURL(file);
      };
      input.click();
    } else {
      setDecodeNote('Gallery pick is available in the web preview and on device builds with the image picker installed.');
      setTimeout(() => setDecodeNote(''), 2600);
    }
  };

  const submitId = () => {
    const value = idValue.trim();
    if (/^\d{10}$/.test(value) || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      setIdOpen(false);
      setIdError('');
      goPay(value);
      return;
    }
    setIdError('Enter a 10-digit account number or a valid email.');
  };

  return (
    <View style={[styles.page, { backgroundColor: colors.neutral[50] }]}>
      <View style={[styles.header, { marginTop: insets.top + 18 }]}><View><Text style={[styles.eyebrow, { color: colors.primary[500] }]}>QUICK PAYMENTS</Text><Text style={[styles.title, { color: colors.neutral[900] }]}>Scan & Pay</Text></View><Pressable accessibilityLabel="Cancel scan" onPress={() => router.back()} style={[styles.close, { backgroundColor: colors.neutral[0] }]}><X color={colors.neutral[900]} size={20} /></Pressable></View>
      {!scanned ? <>
        <View style={styles.cameraCard}>
          <LinearGradient colors={['#182D55', '#08152E']} style={StyleSheet.absoluteFill} />
          <View style={styles.cameraTop}><View style={styles.livePill}><View style={styles.liveDot} /><Text style={styles.liveText}>{cameraOpen ? 'LIVE CAMERA' : 'READY TO SCAN'}</Text></View><Pressable accessibilityLabel="Toggle flashlight" onPress={() => setFlashOn((value) => !value)} style={styles.cameraControl}><Flashlight color={flashOn ? colors.warning[500] : colors.neutral[0]} size={19} /></Pressable></View>
          <View style={styles.scannerFrame}><View style={[styles.corner, styles.cornerTopLeft]} /><View style={[styles.corner, styles.cornerTopRight]} /><View style={[styles.corner, styles.cornerBottomLeft]} /><View style={[styles.corner, styles.cornerBottomRight]} /><View style={styles.scanLine} /><ScanLine color="rgba(255,255,255,0.17)" size={94} strokeWidth={1} /></View>
          <Text style={styles.cameraHint}>{decodeNote || 'Align a Softypay QR code inside the frame'}</Text>
          <View style={styles.cameraBottom}>
            <Pressable accessibilityRole="button" onPress={() => void pickFromGallery()} style={styles.bottomTool}><ImageIcon color={colors.neutral[0]} size={18} /><Text style={styles.bottomToolText}>Gallery</Text></Pressable>
            <Pressable accessibilityRole="button" onPress={() => setIdOpen(true)} style={styles.bottomTool}><Keyboard color={colors.neutral[0]} size={18} /><Text style={styles.bottomToolText}>Enter ID</Text></Pressable>
            <Pressable accessibilityRole="button" onPress={() => { setFacing((value) => (value === 'back' ? 'front' : 'back')); setCameraOpen(true); }} style={styles.bottomTool}><RotateCcw color={colors.neutral[0]} size={18} /><Text style={styles.bottomToolText}>Flip</Text></Pressable>
          </View>
        </View>
        <View style={[styles.securityNote, { backgroundColor: colors.success[50] }]}><ShieldCheck color={colors.success[500]} size={18} /><Text style={[styles.securityCopy, { color: colors.success[700] }]}><Text style={styles.securityStrong}>Secure by design. </Text>We verify every recipient before you pay.</Text></View>
        <PrimaryButton label={cameraOpen ? 'Retry live camera' : 'Open camera scanner'} icon={<ScanLine color={colors.neutral[0]} size={18} />} onPress={() => setCameraOpen(true)} style={styles.demoButton} />
        <Pressable accessibilityRole="button" onPress={() => router.push('/receive')} style={[styles.myQrButton, { backgroundColor: colors.primary[50] }]}>
          <QrCode color={colors.primary[600]} size={18} />
          <Text style={[styles.myQrText, { color: colors.primary[600] }]}>My QR code</Text>
          <ArrowRight color={colors.primary[600]} size={16} />
        </Pressable>
        <Modal animationType="slide" onRequestClose={() => setCameraOpen(false)} transparent visible={cameraOpen}>
          <View style={styles.liveWrap}>
            <CameraView
              barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
              enableTorch={flashOn}
              facing={facing}
              onBarcodeScanned={({ data }) => handleScanned(data)}
              style={StyleSheet.absoluteFill}
            />
            <Pressable accessibilityLabel="Close live camera" onPress={() => setCameraOpen(false)} style={styles.liveClose}>
              <X color={colors.neutral[0]} size={22} />
            </Pressable>
            <View style={styles.liveHintWrap}><Text style={styles.liveHint}>Point at a Softypay QR code</Text></View>
          </View>
        </Modal>
        <Modal animationType="fade" onRequestClose={() => setIdOpen(false)} transparent visible={idOpen}>
          <Pressable onPress={() => setIdOpen(false)} style={styles.idBackdrop}>
            <Pressable style={[styles.idCard, { backgroundColor: colors.neutral[0] }]} onPress={() => undefined}>
              <Text style={[styles.idTitle, { color: colors.neutral[900] }]}>Enter recipient ID</Text>
              <Text style={[styles.idSubtitle, { color: colors.neutral[500] }]}>Type a 10-digit Softypay account number or the person&apos;s email.</Text>
              <TextInput
                autoCapitalize="none"
                onChangeText={(text) => { setIdValue(text); setIdError(''); }}
                placeholder="Account number or email"
                placeholderTextColor={colors.neutral[400]}
                style={[styles.idInput, { borderColor: idError ? colors.error[500] : colors.neutral[200], color: colors.neutral[900] }]}
                value={idValue}
              />
              {idError ? <Text style={[styles.idError, { color: colors.error[600] }]}>{idError}</Text> : null}
              <PrimaryButton label="Continue" onPress={submitId} style={styles.idButton} />
              <Pressable accessibilityRole="button" onPress={() => setIdOpen(false)} style={styles.idCancel}><Text style={[styles.idCancelText, { color: colors.neutral[500] }]}>Cancel</Text></Pressable>
            </Pressable>
          </Pressable>
        </Modal>
      </> : <View style={styles.resultWrap}><View style={[styles.successIcon, { backgroundColor: colors.success[500] }]}><Check color={colors.neutral[0]} size={30} strokeWidth={3} /></View><Text style={[styles.resultTitle, { color: colors.neutral[900] }]}>Recipient verified</Text><Text style={[styles.resultSubtitle, { color: colors.neutral[500] }]}>You are about to pay a verified Softypay wallet.</Text><View style={[styles.recipientCard, { backgroundColor: colors.neutral[0], borderColor: colors.neutral[100] }]}><View style={[styles.recipientAvatar, { backgroundColor: colors.primary[50] }]}><Check color={colors.primary[500]} size={22} /></View><View style={styles.recipientCopy}><Text style={[styles.recipientName, { color: colors.neutral[900] }]}>{recipientName}</Text><Text style={[styles.recipientId, { color: colors.neutral[500] }]}>{recipient} · Verified wallet</Text></View><ShieldCheck color={colors.success[500]} size={20} /></View><PrimaryButton label="Continue to payment" onPress={() => goPay(recipient)} style={styles.fullButton} /><Pressable onPress={() => setScanned(false)} style={styles.cancel}><Text style={[styles.cancelText, { color: colors.primary[500] }]}>Scan a different code</Text></Pressable></View>}
      {decoding ? <View style={styles.decodingWrap}><ActivityIndicator color={colors.primary[500]} /></View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, paddingHorizontal: 20, paddingTop: 21 },
  header: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', marginBottom: 25 },
  eyebrow: { fontFamily: 'System', fontSize: 10, fontWeight: '800', letterSpacing: 1.2 },
  title: { fontFamily: 'System', fontSize: 30, fontWeight: '800', letterSpacing: -1.1, marginTop: 5 },
  close: { alignItems: 'center', borderRadius: 20, height: 40, justifyContent: 'center', width: 40 },
  cameraCard: { borderRadius: radii.xl, height: 445, overflow: 'hidden', padding: 20, position: 'relative' },
  cameraTop: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  livePill: { alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: radii.pill, flexDirection: 'row', gap: 7, paddingHorizontal: 11, paddingVertical: 8 },
  liveDot: { backgroundColor: colors.success[500], borderRadius: 5, height: 8, width: 8 },
  liveText: { color: colors.neutral[0], fontFamily: 'System', fontSize: 9, fontWeight: '800', letterSpacing: 1 },
  cameraControl: { alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: 20, height: 39, justifyContent: 'center', width: 39 },
  scannerFrame: { alignItems: 'center', alignSelf: 'center', height: 210, justifyContent: 'center', marginTop: 30, position: 'relative', width: 210 },
  corner: { borderColor: colors.secondary[400], height: 30, position: 'absolute', width: 30 },
  cornerTopLeft: { borderLeftWidth: 3, borderTopWidth: 3, left: 0, top: 0 },
  cornerTopRight: { borderRightWidth: 3, borderTopWidth: 3, right: 0, top: 0 },
  cornerBottomLeft: { borderBottomWidth: 3, borderLeftWidth: 3, bottom: 0, left: 0 },
  cornerBottomRight: { borderBottomWidth: 3, borderRightWidth: 3, bottom: 0, right: 0 },
  scanLine: { backgroundColor: colors.secondary[400], height: 2, left: 9, opacity: 0.9, position: 'absolute', right: 9, top: '50%' },
  cameraHint: { color: 'rgba(255,255,255,0.78)', fontFamily: 'System', fontSize: 12, marginTop: 22, minHeight: 18, textAlign: 'center' },
  cameraBottom: { bottom: 23, flexDirection: 'row', justifyContent: 'space-around', left: 18, position: 'absolute', right: 18 },
  bottomTool: { alignItems: 'center', gap: 6, minWidth: 56 },
  bottomToolText: { color: 'rgba(255,255,255,0.78)', fontFamily: 'System', fontSize: 10 },
  securityNote: { alignItems: 'flex-start', borderRadius: radii.md, flexDirection: 'row', gap: 9, marginTop: 18, padding: 13 },
  securityCopy: { flex: 1, fontFamily: 'System', fontSize: 11, lineHeight: 17 },
  securityStrong: { fontWeight: '800' },
  demoButton: { marginTop: 16 },
  myQrButton: { alignItems: 'center', borderRadius: radii.pill, flexDirection: 'row', gap: 9, justifyContent: 'center', marginTop: 12, paddingVertical: 14 },
  myQrText: { fontFamily: 'System', fontSize: 13, fontWeight: '800' },
  liveWrap: { backgroundColor: '#07162E', flex: 1 },
  liveClose: { alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.45)', borderRadius: 22, height: 44, justifyContent: 'center', position: 'absolute', right: 18, top: 54, width: 44 },
  liveHintWrap: { alignItems: 'center', bottom: 60, left: 0, position: 'absolute', right: 0 },
  liveHint: { color: 'rgba(255,255,255,0.85)', fontFamily: 'System', fontSize: 12, fontWeight: '700' },
  idBackdrop: { alignItems: 'center', backgroundColor: 'rgba(8,13,26,0.6)', flex: 1, justifyContent: 'flex-end' },
  idCard: { borderTopLeftRadius: radii.xl, borderTopRightRadius: radii.xl, padding: 22, width: '100%' },
  idTitle: { fontFamily: 'System', fontSize: 18, fontWeight: '800' },
  idSubtitle: { fontFamily: 'System', fontSize: 12, lineHeight: 18, marginTop: 6 },
  idInput: { borderRadius: radii.md, borderWidth: 1.4, fontFamily: 'System', fontSize: 14, marginTop: 16, paddingHorizontal: 14, paddingVertical: 12 },
  idError: { fontFamily: 'System', fontSize: 11, fontWeight: '700', marginTop: 8 },
  idButton: { marginTop: 16 },
  idCancel: { alignItems: 'center', paddingVertical: 14 },
  idCancelText: { fontFamily: 'System', fontSize: 12, fontWeight: '800' },
  resultWrap: { alignItems: 'center', flex: 1, paddingTop: 42 },
  successIcon: { alignItems: 'center', borderRadius: 34, height: 68, justifyContent: 'center', width: 68 },
  resultTitle: { fontFamily: 'System', fontSize: 24, fontWeight: '800', marginTop: 20 },
  resultSubtitle: { fontFamily: 'System', fontSize: 13, lineHeight: 20, marginTop: 8, maxWidth: 280, textAlign: 'center' },
  recipientCard: { alignItems: 'center', borderRadius: radii.md, borderWidth: 1, flexDirection: 'row', marginTop: 30, padding: 14, width: '100%' },
  recipientAvatar: { alignItems: 'center', borderRadius: 23, height: 46, justifyContent: 'center', width: 46 },
  recipientCopy: { flex: 1, marginLeft: 11 },
  recipientName: { fontFamily: 'System', fontSize: 14, fontWeight: '800' },
  recipientId: { fontFamily: 'System', fontSize: 10, marginTop: 5 },
  fullButton: { marginTop: 18, width: '100%' },
  cancel: { paddingVertical: 18 },
  cancelText: { fontFamily: 'System', fontSize: 12, fontWeight: '800' },
  decodingWrap: { alignItems: 'center', backgroundColor: 'rgba(8,13,26,0.5)', bottom: 0, justifyContent: 'center', left: 0, position: 'absolute', right: 0, top: 0 },
});
