import { useEffect, useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { Asset } from 'expo-asset';
import { colors } from '@/constants/theme';

const logoSource = require('@/assets/images/file_0000000062ac91f4acac5cb41b5001d4.png');

type SoftPayLogoProps = {
  size?: number;
  showWordmark?: boolean;
  wordmarkColor?: string;
  compact?: boolean;
};

export function SoftPayLogo({
  size = 48,
  showWordmark = true,
  wordmarkColor = colors.neutral[900],
  compact = false,
}: SoftPayLogoProps) {
  const [imageReady, setImageReady] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    // Force-decode this exact asset; resolves instantly once already cached.
    Asset.loadAsync([logoSource])
      .then(() => {
        if (!cancelled) setImageReady(true);
      })
      .catch(() => {
        if (!cancelled) setImageFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const showImage = imageReady && !imageFailed;

  return (
    <View style={styles.row}>
      {showImage ? (
        <Image
          accessibilityLabel="Softypay logo"
          onError={() => setImageFailed(true)}
          source={logoSource}
          style={[styles.mark, { width: size, height: size * 0.76 }]}
        />
      ) : (
        <View style={[styles.markFallback, { width: size, height: size * 0.76 }]}>
          <Text style={[styles.markFallbackText, { fontSize: size * 0.34 }]}>S</Text>
        </View>
      )}
      {showWordmark ? (
        <Text style={[styles.wordmark, { color: wordmarkColor, fontSize: compact ? 21 : 27 }]}>Softy<Text style={styles.pay}>pay</Text></Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  mark: {
    resizeMode: 'contain',
  },
  markFallback: {
    alignItems: 'center',
    backgroundColor: colors.primary[500],
    borderRadius: 10,
    justifyContent: 'center',
  },
  markFallbackText: {
    color: colors.neutral[0],
    fontFamily: 'System',
    fontWeight: '800',
  },
  wordmark: {
    fontFamily: 'System',
    fontWeight: '800',
    letterSpacing: -1.1,
  },
  pay: {
    color: colors.secondary[500],
  },
});
