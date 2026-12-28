import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { colors } from '@/constants/theme';
import { SoftPayLogo } from './SoftPayLogo';

type SoftPayLoaderProps = {
  size?: number;
};

export function SoftPayLoader({ size = 64 }: SoftPayLoaderProps) {
  const rotation = useSharedValue(0);

  useEffect(() => {
    rotation.value = withRepeat(
      withTiming(360, { duration: 1300, easing: Easing.linear }),
      -1,
      false,
    );
  }, [rotation]);

  const ringStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }],
  }));

  return (
    <View style={[styles.loader, { width: size + 34, height: size + 34 }]}>
      <Animated.View style={[styles.ring, { borderRadius: (size + 34) / 2 }, ringStyle]} />
      <View style={[styles.logoWrap, { width: size, height: size }]}>
        <SoftPayLogo size={size * 0.68} showWordmark={false} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  loader: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  ring: {
    borderColor: colors.primary[500],
    borderRightColor: 'transparent',
    borderTopColor: colors.secondary[500],
    borderWidth: 2,
    height: '100%',
    position: 'absolute',
    width: '100%',
  },
  logoWrap: {
    alignItems: 'center',
    backgroundColor: colors.neutral[0],
    borderRadius: 20,
    justifyContent: 'center',
  },
});
