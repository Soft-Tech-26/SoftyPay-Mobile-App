import { Image, StyleSheet, Text, View } from 'react-native';
import { colors } from '@/constants/theme';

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
  return (
    <View style={styles.row}>
      <Image
        accessibilityLabel="Softypay logo"
        source={require('@/assets/images/file_0000000062ac91f4acac5cb41b5001d4.png')}
        style={[styles.mark, { width: size, height: size * 0.76 }]}
      />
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
  wordmark: {
    fontFamily: 'System',
    fontWeight: '800',
    letterSpacing: -1.1,
  },
  pay: {
    color: colors.secondary[500],
  },
});
