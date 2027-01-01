import { useEffect, useRef, useState } from 'react';
import type { View as RNView } from 'react-native';
import { Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Check, Download, Share2, X } from 'lucide-react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { captureRef } from 'react-native-view-shot';
import * as MediaLibrary from 'expo-media-library';
import * as Sharing from 'expo-sharing';
import { colors, radii } from '@/constants/theme';
import { SoftPayQrCode } from '@/components/SoftPayQrCode';

type QrDetailModalProps = {
  open: boolean;
  email: string;
  name: string;
  onClose: () => void;
};

export function QrDetailModal({ open, email, name, onClose }: QrDetailModalProps) {
  const qrWrapRef = useRef<RNView | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState('');
  const opacity = useSharedValue(0);
  const scale = useSharedValue(0.86);

  useEffect(() => {
    if (open) {
      opacity.value = withTiming(1, { duration: 240 });
      scale.value = withTiming(1, { duration: 280, easing: Easing.out(Easing.cubic) });
    } else {
      opacity.value = withTiming(0, { duration: 180 });
      scale.value = withTiming(0.86, { duration: 180 });
    }
  }, [open, opacity, scale]);

  const backdropStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));
  const cardStyle = useAnimatedStyle(() => ({ opacity: opacity.value, transform: [{ scale: scale.value }] }));

  const showDone = (message: string) => {
    setDone(message);
    setTimeout(() => setDone(''), 2200);
  };

  const handleDownload = async () => {
    if (busy || !qrWrapRef.current) return;
    setBusy(true);
    try {
      const uri = await captureRef(qrWrapRef.current, { format: 'png', quality: 1 });
      if (Platform.OS === 'web') {
        const blob = await (await fetch(uri)).blob();
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'softypay-qr.png';
        link.click();
        URL.revokeObjectURL(url);
        showDone('QR code downloaded');
        return;
      }
      const permission = await MediaLibrary.requestPermissionsAsync();
      if (permission.granted) {
        await MediaLibrary.saveToLibraryAsync(uri);
        showDone('Saved to your photos');
        return;
      }
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri);
        showDone('QR code shared');
        return;
      }
      showDone('Could not save — permission needed');
    } catch {
      showDone('Could not save the QR code');
    } finally {
      setBusy(false);
    }
  };

  const handleShare = async () => {
    try {
      const message = `Pay me on Softypay — scan this QR or send to ${email}.`;
      if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.share) {
        await navigator.share({ title: 'My Softypay QR', text: message });
        return;
      }
      if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(message);
        showDone('Share text copied');
        return;
      }
      if (await Sharing.isAvailableAsync()) {
        showDone('Open the app share sheet from your photo gallery');
      }
    } catch {
      // user cancelled; nothing to do
    }
  };

  return (
    <Modal animationType="none" transparent visible={open} onRequestClose={onClose}>
      <View style={styles.root}>
        <Animated.View style={[StyleSheet.absoluteFill, styles.backdrop, backdropStyle]} />
        <Animated.View style={[styles.card, cardStyle]}>
          <Pressable accessibilityLabel="Close QR view" onPress={onClose} style={styles.close}>
            <X color={colors.neutral[0]} size={20} />
          </Pressable>
          <View ref={qrWrapRef} style={styles.qrWrap} collapsable={false}>
            <SoftPayQrCode size={250} value={`softypay:pay:${email}`} />
          </View>
          <Text style={styles.name}>{name}</Text>
          <Text style={styles.email}>{email}</Text>
          <Text style={styles.hint}>Ask friends to scan this code to pay you instantly.</Text>
          <View style={styles.actions}>
            <Pressable accessibilityRole="button" disabled={busy} onPress={() => void handleDownload()} style={[styles.action, styles.actionPrimary]}>
              {done && done.includes('oaded') || done.includes('photos') ? <Check color={colors.neutral[0]} size={16} /> : <Download color={colors.neutral[0]} size={16} />}
              <Text style={[styles.actionText, styles.actionTextLight]}>{busy ? 'Saving…' : 'Download QR'}</Text>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={() => void handleShare()} style={styles.action}>
              <Share2 color={colors.primary[500]} size={16} />
              <Text style={styles.actionText}>Share</Text>
            </Pressable>
          </View>
          {done ? <Text style={styles.doneText}>{done}</Text> : null}
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { alignItems: 'center', flex: 1, justifyContent: 'center', padding: 24 },
  backdrop: { backgroundColor: 'rgba(8,13,26,0.72)' },
  card: { alignItems: 'center', backgroundColor: colors.neutral[0], borderRadius: radii.xl, padding: 24, width: '100%', maxWidth: 360 },
  close: { alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.55)', borderRadius: 19, height: 38, justifyContent: 'center', position: 'absolute', right: 14, top: 14, width: 38 },
  qrWrap: { alignItems: 'center', backgroundColor: colors.neutral[0], borderRadius: radii.lg, padding: 10 },
  name: { color: colors.neutral[900], fontFamily: 'System', fontSize: 18, fontWeight: '800', marginTop: 16 },
  email: { color: colors.neutral[500], fontFamily: 'System', fontSize: 12, marginTop: 4 },
  hint: { color: colors.neutral[500], fontFamily: 'System', fontSize: 11, lineHeight: 16, marginTop: 10, textAlign: 'center' },
  actions: { flexDirection: 'row', gap: 10, marginTop: 18 },
  action: { alignItems: 'center', borderColor: colors.primary[500], borderRadius: radii.pill, borderWidth: 1.4, flexDirection: 'row', gap: 7, paddingHorizontal: 20, paddingVertical: 11 },
  actionPrimary: { backgroundColor: colors.primary[500] },
  actionText: { color: colors.primary[500], fontFamily: 'System', fontSize: 12, fontWeight: '800' },
  actionTextLight: { color: colors.neutral[0] },
  doneText: { color: colors.success[700], fontFamily: 'System', fontSize: 11, fontWeight: '700', marginTop: 12 },
});
