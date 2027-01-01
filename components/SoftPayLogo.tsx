import { useEffect, useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { colors } from '@/constants/theme';

const logoImage = require('@/assets/images/file_0000000062ac91f4acac5cb41b5001d4.png');

type SoftPayLogoProps = {
  size?: number;
  showWordmark?: boolean;
  wordmarkColor?: string;
  compact?: boolean;
};

/*
The real logo artwork is rendered inside a white rounded tile so it stays
visible on light headers and on blue surfaces alike. If the image ever fails
to load, the drawn "S" monogram takes its place so the brand never disappears.
*/
export function SoftPayLogo({ size = 48, showWordmark = true, wordmarkColor = colors.neutral[900], compact = false }: SoftPayLogoProps) {
  const [mounted, setMounted] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setMounted(true), 20);
    return () => clearTimeout(timer);
  }, []);

  const tile = size * 0.78;
  const showDrawnFallback = imageFailed;

  return (
    <View style={styles.row}>
      <View
        style={[
          styles.mark,
          {
            borderRadius: tile * 0.28,
            height: tile,
            opacity: mounted ? 1 : 0,
            width: tile,
          },
        ]}
      >
        {showDrawnFallback ? (
          <>
            <View style={[styles.fallbackTile, { backgroundColor: colors.primary[500], borderRadius: tile * 0.24, height: tile * 0.86, width: tile * 0.86 }]}>
              <Text style={[styles.markText, { fontSize: tile * 0.44 }]}>S</Text>
            </View>
          </>
        ) : (
          <Image
            accessibilityLabel="Softypay logo"
            onError={() => setImageFailed(true)}
            resizeMode="contain"
            source={logoImage}
            style={{ height: tile * 0.82, width: tile * 0.82 }}
          />
        )}
      </View>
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
    alignItems: 'center',
    backgroundColor: colors.neutral[0],
    borderWidth: 1,
    borderColor: colors.neutral[200],
    justifyContent: 'center',
    overflow: 'hidden',
  },
  fallbackTile: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  markText: {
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
