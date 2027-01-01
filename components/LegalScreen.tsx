import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft } from 'lucide-react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { colors, radii } from '@/constants/theme';
import { SoftPayLogo } from '@/components/SoftPayLogo';

type Section = { heading: string; paragraphs: string[] };

type LegalContentProps = {
  eyebrow: string;
  title: string;
  updated: string;
  intro: string;
  sections: Section[];
};

export function LegalScreen({ eyebrow, title, updated, intro, sections }: LegalContentProps) {
  const insets = useSafeAreaInsets();
  const entrance = useSharedValue(20);
  const opacity = useSharedValue(0);

  useEffect(() => {
    entrance.value = withDelay(60, withTiming(0, { duration: 500, easing: Easing.out(Easing.cubic) }));
    opacity.value = withDelay(60, withTiming(1, { duration: 500 }));
  }, [entrance, opacity]);

  const entranceStyle = useAnimatedStyle(() => ({ opacity: opacity.value, transform: [{ translateY: entrance.value }] }));

  return (
    <View style={styles.page}>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 14 }]} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Pressable accessibilityLabel="Go back" onPress={() => router.back()} style={styles.back}><ArrowLeft color={colors.neutral[900]} size={21} /></Pressable>
          <SoftPayLogo size={26} compact />
        </View>
        <Animated.View style={entranceStyle}>
          <Text style={styles.eyebrow}>{eyebrow}</Text>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.updated}>Last updated: {updated}</Text>
          <Text style={styles.intro}>{intro}</Text>
          {sections.map((section) => (
            <View key={section.heading} style={styles.section}>
              <Text style={styles.sectionHeading}>{section.heading}</Text>
              {section.paragraphs.map((paragraph, index) => (
                <Text key={index} style={styles.paragraph}>{paragraph}</Text>
              ))}
            </View>
          ))}
          <Text style={styles.footer}>Questions? Reach us at support@softypay.app.</Text>
        </Animated.View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { backgroundColor: colors.neutral[50], flex: 1 },
  content: { paddingHorizontal: 20, paddingBottom: 40 },
  header: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  back: { alignItems: 'center', height: 40, justifyContent: 'center', width: 26 },
  eyebrow: { color: colors.primary[500], fontFamily: 'System', fontSize: 10, fontWeight: '800', letterSpacing: 1.2, marginTop: 26 },
  title: { color: colors.neutral[900], fontFamily: 'System', fontSize: 27, fontWeight: '800', letterSpacing: -0.8, marginTop: 6 },
  updated: { color: colors.neutral[400], fontFamily: 'System', fontSize: 11, marginTop: 8 },
  intro: { color: colors.neutral[700], fontFamily: 'System', fontSize: 13, lineHeight: 20, marginTop: 16 },
  section: { marginTop: 22 },
  sectionHeading: { color: colors.neutral[900], fontFamily: 'System', fontSize: 15, fontWeight: '800' },
  paragraph: { color: colors.neutral[700], fontFamily: 'System', fontSize: 12, lineHeight: 19, marginTop: 8 },
  footer: { color: colors.neutral[500], fontFamily: 'System', fontSize: 12, marginTop: 26, textAlign: 'center' },
});
