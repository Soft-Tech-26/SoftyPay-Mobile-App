import { useMemo, useState } from 'react';
import { Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Check, ChevronDown, Search, X } from 'lucide-react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { colors, radii } from '@/constants/theme';

type Option = { value: string; label: string; hint?: string };

type SearchablePickerProps = {
  label: string;
  placeholder: string;
  options: Option[];
  value: string | null;
  error?: string;
  onSelect: (value: string) => void;
  searchPlaceholder?: string;
};

export function SearchablePicker({ label, placeholder, options, value, error, onSelect, searchPlaceholder }: SearchablePickerProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const selected = options.find((option) => option.value === value) ?? null;

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return options;
    return options.filter((option) => option.label.toLowerCase().includes(needle));
  }, [options, query]);

  const openPicker = () => {
    setQuery('');
    setOpen(true);
  };

  const choose = (option: Option) => {
    onSelect(option.value);
    setOpen(false);
  };

  const backdropOpacity = useSharedValue(0);
  const sheetTranslate = useSharedValue(40);
  const backdropStyle = useAnimatedStyle(() => ({ opacity: backdropOpacity.value }));
  const sheetStyle = useAnimatedStyle(() => ({ transform: [{ translateY: sheetTranslate.value }] }));
  const animateIn = () => {
    backdropOpacity.value = withTiming(1, { duration: 220 });
    sheetTranslate.value = withTiming(0, { duration: 260, easing: Easing.out(Easing.cubic) });
  };
  const animateOut = () => {
    backdropOpacity.value = withTiming(0, { duration: 180 });
    sheetTranslate.value = withTiming(40, { duration: 200, easing: Easing.in(Easing.cubic) });
  };

  return (
    <View>
      <Text style={styles.label}>{label}</Text>
      <Pressable accessibilityRole="button" onPress={openPicker} style={[styles.select, error && styles.selectError]}>
        <Text style={[styles.selectValue, !selected && styles.selectPlaceholder]}>{selected ? selected.label : placeholder}</Text>
        <ChevronDown color={colors.neutral[500]} size={18} />
      </Pressable>
      {error ? <Text style={styles.errorText}>{error}</Text> : null}

      <Modal animationType="none" transparent visible={open} onRequestClose={() => { animateOut(); setTimeout(() => setOpen(false), 180); }}>
        <View style={styles.modalRoot}>
          <Pressable onPress={() => { animateOut(); setTimeout(() => setOpen(false), 180); }} style={StyleSheet.absoluteFill}>
            <Animated.View style={[styles.backdrop, backdropStyle]} />
          </Pressable>
          <Animated.View style={[styles.sheet, sheetStyle, Platform.OS === 'web' && { paddingBottom: 24 }]}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>{label}</Text>
              <Pressable accessibilityLabel="Close picker" onPress={() => { animateOut(); setTimeout(() => setOpen(false), 180); }} style={styles.closeButton}>
                <X color={colors.neutral[900]} size={19} />
              </Pressable>
            </View>
            <View style={styles.searchBox}>
              <Search color={colors.neutral[400]} size={17} />
              <TextInput
                autoCorrect={false}
                onChangeText={setQuery}
                placeholder={searchPlaceholder ?? 'Search…'}
                placeholderTextColor={colors.neutral[400]}
                style={styles.searchInput}
                value={query}
              />
            </View>
            <ScrollView keyboardShouldPersistTaps="handled" style={styles.list}>
              {filtered.length === 0 ? <Text style={styles.emptyText}>No match found.</Text> : filtered.map((option) => {
                const isSelected = option.value === value;
                return (
                  <Pressable key={option.value} onPress={() => choose(option)} style={[styles.option, isSelected && styles.optionActive]}>
                    <View style={styles.optionCopy}>
                      <Text style={[styles.optionLabel, isSelected && styles.optionLabelActive]}>{option.label}</Text>
                      {option.hint ? <Text style={styles.optionHint}>{option.hint}</Text> : null}
                    </View>
                    {isSelected ? <Check color={colors.primary[500]} size={17} strokeWidth={2.6} /> : null}
                  </Pressable>
                );
              })}
            </ScrollView>
          </Animated.View>
        </View>
      </Modal>
    </View>
  );
}

export type { Option as PickerOption };

const styles = StyleSheet.create({
  label: { color: colors.neutral[700], fontFamily: 'System', fontSize: 12, fontWeight: '700', marginBottom: 8, marginTop: 18 },
  select: { alignItems: 'center', backgroundColor: colors.neutral[0], borderColor: colors.neutral[100], borderRadius: radii.md, borderWidth: 1, flexDirection: 'row', minHeight: 57, paddingHorizontal: 14 },
  selectError: { borderColor: colors.error[500], borderWidth: 1.4 },
  selectValue: { color: colors.neutral[900], flex: 1, fontFamily: 'System', fontSize: 14 },
  selectPlaceholder: { color: colors.neutral[400] },
  errorText: { color: colors.error[500], fontFamily: 'System', fontSize: 11, fontWeight: '600', marginTop: 7, paddingHorizontal: 3 },
  modalRoot: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { backgroundColor: 'rgba(10,15,28,0.55)', flex: 1 },
  sheet: { backgroundColor: colors.neutral[0], borderTopLeftRadius: radii.xl, borderTopRightRadius: radii.xl, maxHeight: '78%', overflow: 'hidden', paddingBottom: 12 },
  sheetHeader: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 18 },
  sheetTitle: { color: colors.neutral[900], fontFamily: 'System', fontSize: 17, fontWeight: '800' },
  closeButton: { alignItems: 'center', backgroundColor: colors.neutral[50], borderRadius: 18, height: 36, justifyContent: 'center', width: 36 },
  searchBox: { alignItems: 'center', backgroundColor: colors.neutral[50], borderColor: colors.neutral[100], borderRadius: radii.md, borderWidth: 1, flexDirection: 'row', gap: 8, marginHorizontal: 20, marginTop: 14, minHeight: 47, paddingHorizontal: 12 },
  searchInput: { color: colors.neutral[900], flex: 1, fontFamily: 'System', fontSize: 14 },
  list: { marginTop: 8, paddingHorizontal: 12 },
  emptyText: { color: colors.neutral[500], fontFamily: 'System', fontSize: 13, paddingVertical: 24, textAlign: 'center' },
  option: { alignItems: 'center', borderRadius: radii.sm, flexDirection: 'row', minHeight: 54, paddingHorizontal: 10 },
  optionActive: { backgroundColor: colors.primary[50] },
  optionCopy: { flex: 1 },
  optionLabel: { color: colors.neutral[900], fontFamily: 'System', fontSize: 14, fontWeight: '600' },
  optionLabelActive: { color: colors.primary[700], fontWeight: '800' },
  optionHint: { color: colors.neutral[500], fontFamily: 'System', fontSize: 11, marginTop: 3 },
});
