import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors } from '@/constants/theme';

type SoftPayLogoProps = {
  size?: number;
  showWordmark?: boolean;
  wordmarkColor?: string;
  compact?: boolean;
};

/*
The brand mark is drawn (not an image) so it stays visible on any background
and in every theme. The "S" monogram tile keeps the blue brand color, and the
wordmark uses the caller's text color (defaults to the theme's heading color).
*/
export function SoftPayLogo({ size = 48, showWordmark = true, wordmarkColor = colors.neutral[900], compact = false }: SoftPayLogoProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setMounted(true), 20);
    return () => clearTimeout(timer);
  }, []);

  const tile = size * 0.78;

  return (
    <View style={styles.row}>
      <View
        style={[
          styles.mark,
          {
            backgroundColor: colors.primary[500],
            borderRadius: tile * 0.28,
            height: tile,
            opacity: mounted ? 1 : 0,
            width: tile,
          },
        ]}
      >
        <Text style={[styles.markText, { fontSize: tile * 0.52 }]}>S</Text>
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
