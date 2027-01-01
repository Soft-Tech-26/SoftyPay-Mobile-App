import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, Check } from 'lucide-react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { applyThemePreference, colors, radii } from '@/constants/theme';
import { readThemePreference, saveThemePreference, type ThemePreference } from '@/lib/preferences';

const options: Array<{ value: ThemePreference; title: string; description?: string }> = [
  { value: 'light', title: 'Light Mode' },
  { value: 'dark', title: 'Dark Mode' },
  { value: 'system', title: 'System Default', description: 'This will use your device settings' },
];

function ThemeOption({ option, active, onChoose }: { option: (typeof options)[number]; active: boolean; onChoose: () => void }) {
  const scale = useSharedValue(1);
  const checkSize = useSharedValue(active ? 15 : 0);

  useEffect(() => {
    checkSize.value = withTiming(active ? 15 : 0, { duration: 220, easing: Easing.out(Easing.back()) });
  }, [active, checkSize]);

  const optionStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const checkStyle = useAnimatedStyle(() => ({ transform: [{ scale: checkSize.value / 15 }] }));

  return (
    <Animated.View style={optionStyle}>
      <Pressable
        accessibilityRole="radio"
        accessibilityState={{ checked: active }}
        onPressIn={() => { scale.value = withTiming(0.97, { duration: 90 }); }}
        onPressOut={() => { scale.value = withTiming(1, { duration: 140 }); }}
        onPress={onChoose}
        style={[styles.option, active && styles.optionActive]}
      >
        <View><Text style={styles.optionTitle}>{option.title}</Text>{option.description ? <Text style={styles.optionDescription}>{option.description}</Text> : null}</View>
        <View style={[styles.radio, active && styles.radioActive]}>{active ? <Animated.View style={checkStyle}><Check color={colors.neutral[0]} size={15} strokeWidth={3} /></Animated.View> : null}</View>
      </Pressable>
    </Animated.View>
  );
}

export default function ThemesScreen() {
  const [selected, setSelected] = useState<ThemePreference>('system');
  const insets = useSafeAreaInsets();

  useEffect(() => { void readThemePreference().then((value) => { setSelected(value); applyThemePreference(value); }); }, []);

  const chooseTheme = async (value: ThemePreference) => {
    setSelected(value);
    applyThemePreference(value);
    await saveThemePreference(value);
  };

  return (
    <View style={styles.page}>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 14 }]}>
        <View style={styles.header}><Pressable accessibilityLabel="Go back" onPress={() => router.back()} style={styles.back}><ArrowLeft color={colors.neutral[900]} size={21} /></Pressable><Text style={styles.title}>Themes</Text></View>
        <View style={styles.options}>{options.map((option) => (
          <ThemeOption key={option.value} option={option} active={selected === option.value} onChoose={() => void chooseTheme(option.value)} />
        ))}</View>
        <Text style={styles.note}>Your theme preference is saved on this device and will be used across Softypay screens.</Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { backgroundColor: colors.neutral[50], flex: 1 },
  content: { paddingBottom: 40, paddingHorizontal: 20 },
  header: { alignItems: 'center', flexDirection: 'row', gap: 14 },
  back: { alignItems: 'center', height: 40, justifyContent: 'center', width: 26 },
  title: { color: colors.neutral[900], fontFamily: 'System', fontSize: 25, fontWeight: '500' },
  options: { gap: 16, marginTop: 36 },
  option: { alignItems: 'center', backgroundColor: colors.neutral[0], borderColor: colors.neutral[0], borderRadius: radii.lg, borderWidth: 1.5, flexDirection: 'row', justifyContent: 'space-between', minHeight: 94, paddingHorizontal: 22 },
  optionActive: { backgroundColor: colors.primary[50], borderColor: colors.secondary[500] },
  optionTitle: { color: colors.neutral[900], fontFamily: 'System', fontSize: 16, fontWeight: '600' },
  optionDescription: { color: colors.neutral[500], fontFamily: 'System', fontSize: 13, marginTop: 8 },
  radio: { alignItems: 'center', borderColor: colors.neutral[500], borderRadius: 18, borderWidth: 2, height: 31, justifyContent: 'center', width: 31 },
  radioActive: { backgroundColor: colors.success[500], borderColor: colors.success[500] },
  note: { color: colors.neutral[500], fontFamily: 'System', fontSize: 11, lineHeight: 17, marginTop: 20, textAlign: 'center' },
});
