import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Activity, ArrowDownLeft, ArrowUpRight, BusFront, ChevronRight, Clock, MapPin, TrendingUp, Users } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { colors, radii } from '@/constants/theme';

type Order = {
  id: string;
  passenger: string;
  route: string;
  status: 'active' | 'en route' | 'completed';
  fare: string;
  pickup: string;
  dropoff: string;
};

const activeOrders: Order[] = [
  { id: 'TR-9241', passenger: 'Chinedu O.', route: 'Ikeja → Lekki', status: 'active', fare: '₦4,500.00', pickup: 'Oshodi Terminal', dropoff: 'Admiralty Way' },
  { id: 'TR-9238', passenger: 'Aisha B.', route: 'Yaba → Surulere', status: 'en route', fare: '₦2,200.00', pickup: 'Jibowu', dropoff: 'Stadium' },
];

const completedToday: Order[] = [
  { id: 'TR-9210', passenger: 'David A.', route: 'CMS → Ikorodu', status: 'completed', fare: '₦6,800.00', pickup: 'Marina', dropoff: 'Ikorodu Garage' },
  { id: 'TR-9205', passenger: 'Ngozi E.', route: 'Apapa → Festac', status: 'completed', fare: '₦3,900.00', pickup: 'Wharf Road', dropoff: 'First Gate' },
  { id: 'TR-9198', passenger: 'Tunde K.', route: 'Berger → Ojota', status: 'completed', fare: '₦1,850.00', pickup: 'Ojodu', dropoff: 'Millennium' },
];

const earningsBars = [
  { day: 'Mon', height: 42 },
  { day: 'Tue', height: 58 },
  { day: 'Wed', height: 36 },
  { day: 'Thu', height: 74 },
  { day: 'Fri', height: 62 },
  { day: 'Sat', height: 90 },
  { day: 'Sun', height: 30 },
] as const;

export default function AnalysisScreen() {
  const [notice, setNotice] = useState('');
  const entrance = useSharedValue(22);
  const opacity = useSharedValue(0);
  const insets = useSafeAreaInsets();

  useEffect(() => {
    entrance.value = withDelay(80, withTiming(0, { duration: 550, easing: Easing.out(Easing.cubic) }));
    opacity.value = withDelay(80, withTiming(1, { duration: 550 }));
  }, [entrance, opacity]);

  const entranceStyle = useAnimatedStyle(() => ({ opacity: opacity.value, transform: [{ translateY: entrance.value }] }));

  const todayTotal = useMemo(
    () => [...activeOrders, ...completedToday].reduce((sum, order) => sum + Number(order.fare.replace(/[^\d.]/g, '')), 0),
    [],
  );

  return (
    <View style={styles.page}>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 18 }]} showsVerticalScrollIndicator={false}>
        <Animated.View style={entranceStyle}>
          <View style={styles.header}>
            <View>
              <Text style={styles.eyebrow}>TRANSPORTER ANALYSIS</Text>
              <Text style={styles.title}>Your analysis</Text>
            </View>
            <View style={styles.modeBadge}>
              <BusFront color={colors.primary[500]} size={17} />
              <Text style={styles.modeBadgeText}>Transporter</Text>
            </View>
          </View>

          <LinearGradient colors={[colors.primary[700], colors.primary[500]]} style={styles.hero}>
            <View style={styles.heroGlow} />
            <Text style={styles.heroLabel}>Earnings today</Text>
            <Text style={styles.heroValue}>₦{todayTotal.toLocaleString('en-NG', { minimumFractionDigits: 2 })}</Text>
            <View style={styles.heroRow}>
              <View style={styles.heroStat}>
                <ArrowDownLeft color="rgba(255,255,255,0.85)" size={15} />
                <Text style={styles.heroStatText}>19 trips completed</Text>
              </View>
              <View style={styles.heroStat}>
                <Clock color="rgba(255,255,255,0.85)" size={15} />
                <Text style={styles.heroStatText}>6h 40m active</Text>
              </View>
            </View>
          </LinearGradient>

          <View style={styles.metricRow}>
            <View style={styles.metricCard}>
              <View style={styles.metricIconBlue}>
                <Activity color={colors.primary[500]} size={17} />
              </View>
              <Text style={styles.metricValue}>2</Text>
              <Text style={styles.metricLabel}>Active orders</Text>
            </View>
            <View style={styles.metricCard}>
              <View style={styles.metricIconGreen}>
                <TrendingUp color={colors.success[500]} size={17} />
              </View>
              <Text style={styles.metricValue}>₦19,050</Text>
              <Text style={styles.metricLabel}>This week</Text>
            </View>
          </View>
          <View style={styles.metricRow}>
            <View style={styles.metricCard}>
              <View style={styles.metricIconBlue}>
                <Users color={colors.primary[500]} size={17} />
              </View>
              <Text style={styles.metricValue}>143</Text>
              <Text style={styles.metricLabel}>Passengers</Text>
            </View>
            <View style={styles.metricCard}>
              <View style={styles.metricIconGreen}>
                <MapPin color={colors.success[500]} size={17} />
              </View>
              <Text style={styles.metricValue}>8.2 km</Text>
              <Text style={styles.metricLabel}>Avg. distance</Text>
            </View>
          </View>

          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Earnings trend</Text>
            <Text style={styles.sectionHint}>This week</Text>
          </View>
          <View style={styles.chartCard}>
            <View style={styles.chart}>
              <View style={styles.chartLine} />
              {earningsBars.map((bar) => (
                <View key={bar.day} style={styles.barColumn}>
                  <View style={[styles.bar, { height: bar.height }]} />
                  <Text style={styles.barLabel}>{bar.day}</Text>
                </View>
              ))}
            </View>
          </View>

          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Active orders</Text>
            <Text style={styles.sectionHint}>Live now</Text>
          </View>
          <View style={styles.ordersCard}>
            {activeOrders.map((order) => (
              <Pressable key={order.id} onPress={() => setNotice(`Tracking ${order.id} is ready in the next update.`)} style={styles.orderRow}>
                <View style={styles.orderIconLive}>
                  <BusFront color={colors.neutral[0]} size={16} />
                </View>
                <View style={styles.orderCopy}>
                  <Text style={styles.orderTitle}>{order.route}</Text>
                  <Text style={styles.orderSubtitle}>{order.passenger} · {order.pickup} → {order.dropoff}</Text>
                </View>
                <View style={styles.orderRight}>
                  <Text style={styles.orderFare}>{order.fare}</Text>
                  <Text style={styles.orderStatusLive}>{order.status === 'active' ? 'Boarding' : 'En route'}</Text>
                </View>
              </Pressable>
            ))}
            {completedToday.map((order) => (
              <Pressable key={order.id} onPress={() => setNotice(`Receipt for ${order.id} is ready in the next update.`)} style={styles.orderRow}>
                <View style={styles.orderIconDone}>
                  <ChevronRight color={colors.success[700]} size={16} />
                </View>
                <View style={styles.orderCopy}>
                  <Text style={styles.orderTitle}>{order.route}</Text>
                  <Text style={styles.orderSubtitle}>{order.passenger} · {order.pickup} → {order.dropoff}</Text>
                </View>
                <View style={styles.orderRight}>
                  <Text style={styles.orderFare}>{order.fare}</Text>
                  <Text style={styles.orderStatusDone}>Completed</Text>
                </View>
              </Pressable>
            ))}
          </View>

          {notice ? (
            <Pressable onPress={() => setNotice('')} style={styles.notice}>
              <Text style={styles.noticeText}>{notice}</Text>
              <Text style={styles.noticeDismiss}>Dismiss</Text>
            </Pressable>
          ) : null}

          <View style={styles.reassurance}>
            <ArrowUpRight color={colors.primary[500]} size={15} />
            <Text style={styles.reassuranceText}>Fares settle into your Softypay wallet as each trip completes.</Text>
          </View>
        </Animated.View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { backgroundColor: colors.neutral[50], flex: 1 },
  content: { paddingBottom: 108, paddingHorizontal: 20, paddingTop: 21 },
  header: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  eyebrow: { color: colors.primary[500], fontFamily: 'System', fontSize: 10, fontWeight: '800', letterSpacing: 1.2 },
  title: { color: colors.neutral[900], fontFamily: 'System', fontSize: 30, fontWeight: '800', letterSpacing: -1.1, marginTop: 5 },
  modeBadge: { alignItems: 'center', backgroundColor: colors.neutral[0], borderColor: colors.neutral[100], borderRadius: radii.pill, borderWidth: 1, flexDirection: 'row', gap: 6, paddingHorizontal: 12, paddingVertical: 9 },
  modeBadgeText: { color: colors.primary[500], fontFamily: 'System', fontSize: 11, fontWeight: '800' },
  hero: { borderRadius: radii.lg, marginTop: 21, minHeight: 148, overflow: 'hidden', padding: 21 },
  heroGlow: { backgroundColor: colors.secondary[500], borderRadius: 100, height: 150, opacity: 0.22, position: 'absolute', right: -55, top: -60, width: 150 },
  heroLabel: { color: 'rgba(255,255,255,0.72)', fontFamily: 'System', fontSize: 12 },
  heroValue: { color: colors.neutral[0], fontFamily: 'System', fontSize: 30, fontWeight: '800', letterSpacing: -1, marginTop: 8 },
  heroRow: { flexDirection: 'row', gap: 18, marginTop: 14 },
  heroStat: { alignItems: 'center', flexDirection: 'row', gap: 5 },
  heroStatText: { color: 'rgba(255,255,255,0.85)', fontFamily: 'System', fontSize: 10, fontWeight: '600' },
  metricRow: { flexDirection: 'row', gap: 12, marginTop: 14 },
  metricCard: { backgroundColor: colors.neutral[0], borderColor: colors.neutral[100], borderRadius: radii.md, borderWidth: 1, flex: 1, padding: 14 },
  metricIconBlue: { alignItems: 'center', backgroundColor: colors.primary[50], borderRadius: 11, height: 34, justifyContent: 'center', width: 34 },
  metricIconGreen: { alignItems: 'center', backgroundColor: colors.success[50], borderRadius: 11, height: 34, justifyContent: 'center', width: 34 },
  metricValue: { color: colors.neutral[900], fontFamily: 'System', fontSize: 18, fontWeight: '800', letterSpacing: -0.5, marginTop: 10 },
  metricLabel: { color: colors.neutral[500], fontFamily: 'System', fontSize: 10, marginTop: 3 },
  sectionHeader: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12, marginTop: 26 },
  sectionTitle: { color: colors.neutral[900], fontFamily: 'System', fontSize: 16, fontWeight: '800' },
  sectionHint: { color: colors.neutral[500], fontFamily: 'System', fontSize: 11 },
  chartCard: { backgroundColor: colors.neutral[0], borderColor: colors.neutral[100], borderRadius: radii.md, borderWidth: 1, padding: 16 },
  chart: { alignItems: 'flex-end', flexDirection: 'row', height: 112, justifyContent: 'space-between', position: 'relative' },
  chartLine: { backgroundColor: colors.neutral[100], bottom: 24, height: 1, left: 0, position: 'absolute', right: 0 },
  barColumn: { alignItems: 'center', justifyContent: 'flex-end', width: 26 },
  bar: { backgroundColor: colors.primary[500], borderRadius: 6, minHeight: 8, opacity: 0.92, width: 12 },
  barLabel: { color: colors.neutral[400], fontFamily: 'System', fontSize: 9, marginTop: 8 },
  ordersCard: { backgroundColor: colors.neutral[0], borderColor: colors.neutral[100], borderRadius: radii.md, borderWidth: 1, paddingHorizontal: 13 },
  orderRow: { alignItems: 'center', borderBottomColor: colors.neutral[100], borderBottomWidth: 1, flexDirection: 'row', minHeight: 74 },
  orderIconLive: { alignItems: 'center', backgroundColor: colors.primary[500], borderRadius: 13, height: 38, justifyContent: 'center', marginRight: 11, width: 38 },
  orderIconDone: { alignItems: 'center', backgroundColor: colors.success[50], borderRadius: 13, height: 38, justifyContent: 'center', marginRight: 11, width: 38 },
  orderCopy: { flex: 1 },
  orderTitle: { color: colors.neutral[900], fontFamily: 'System', fontSize: 12, fontWeight: '700' },
  orderSubtitle: { color: colors.neutral[500], fontFamily: 'System', fontSize: 10, marginTop: 4 },
  orderRight: { alignItems: 'flex-end' },
  orderFare: { color: colors.neutral[900], fontFamily: 'System', fontSize: 12, fontWeight: '800' },
  orderStatusLive: { color: colors.primary[500], fontFamily: 'System', fontSize: 9, fontWeight: '700', marginTop: 4 },
  orderStatusDone: { color: colors.success[500], fontFamily: 'System', fontSize: 9, fontWeight: '700', marginTop: 4 },
  notice: { alignItems: 'center', backgroundColor: colors.primary[50], borderRadius: radii.md, flexDirection: 'row', gap: 8, marginTop: 16, paddingHorizontal: 12, paddingVertical: 11 },
  noticeText: { color: colors.primary[700], flex: 1, fontFamily: 'System', fontSize: 11, fontWeight: '600' },
  noticeDismiss: { color: colors.primary[500], fontFamily: 'System', fontSize: 10, fontWeight: '800' },
  reassurance: { alignItems: 'flex-start', backgroundColor: colors.neutral[0], borderRadius: radii.md, flexDirection: 'row', gap: 9, marginTop: 18, padding: 14 },
  reassuranceText: { color: colors.neutral[500], flex: 1, fontFamily: 'System', fontSize: 10, lineHeight: 16 },
});
