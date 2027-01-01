import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowDownLeft, ArrowUpRight, Bell, BellOff, CheckCheck, ShieldCheck } from 'lucide-react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { colors, radii } from '@/constants/theme';
import { fetchNotifications, markNotificationsRead, notificationTime, type NotificationRow } from '@/lib/notifications';

export default function NotificationsScreen() {
  const [items, setItems] = useState<NotificationRow[] | null>(null);
  const insets = useSafeAreaInsets();
  const entrance = useSharedValue(18);
  const opacity = useSharedValue(0);

  useEffect(() => {
    entrance.value = withDelay(60, withTiming(0, { duration: 480, easing: Easing.out(Easing.cubic) }));
    opacity.value = withDelay(60, withTiming(1, { duration: 480 }));
    void fetchNotifications(40).then((rows) => {
      setItems(rows);
      const unread = rows?.filter((row) => !row.read).map((row) => row.id) ?? [];
      if (unread.length > 0) {
        void markNotificationsRead(unread).then(() => {
          setItems((current) => current?.map((row) => ({ ...row, read: true })) ?? null);
        });
      }
    });
  }, [entrance, opacity]);

  const entranceStyle = useAnimatedStyle(() => ({ opacity: opacity.value, transform: [{ translateY: entrance.value }] }));

  return (
    <View style={styles.page}>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 14 }]} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Pressable accessibilityLabel="Go back" onPress={() => router.back()} style={styles.back}><Bell color={colors.primary[900]} size={21} /></Pressable>
          <Text style={styles.title}>Notifications</Text>
          <Pressable accessibilityLabel="Notification preferences" onPress={() => router.push('/settings' as never)}><Text style={styles.manageLink}>Manage</Text></Pressable>
        </View>

        {items === null ? (
          <Text style={styles.emptyText}>Loading your notifications…</Text>
        ) : items.length === 0 ? (
          <View style={styles.emptyWrap}>
            <View style={styles.emptyIcon}><BellOff color={colors.primary[500]} size={24} /></View>
            <Text style={styles.emptyTitle}>Nothing here yet</Text>
            <Text style={styles.emptyBody}>Alerts about money you receive, bill payments and sign-ins from new devices will appear here.</Text>
          </View>
        ) : (
          <Animated.View style={entranceStyle}>
            <View style={styles.card}>
              {items.map((item, index) => (
                <NotificationItem key={item.id} item={item} last={index === items.length - 1} />
              ))}
            </View>
            <View style={styles.readNote}>
              <CheckCheck color={colors.success[500]} size={14} />
              <Text style={styles.readNoteText}>Opened notifications are marked as read.</Text>
            </View>
          </Animated.View>
        )}
        <View style={{ height: 30 }} />
      </ScrollView>
    </View>
  );
}

function NotificationItem({ item, last }: { item: NotificationRow; last: boolean }) {
  const isSecurity = item.kind === 'security';
  const incoming = item.title === 'Wallet funded' || item.title === 'Money received';
  return (
    <View style={[styles.row, !last && styles.rowBorder]}>
      <View style={[styles.icon, isSecurity ? styles.iconSecurity : incoming ? styles.iconIn : styles.iconOut]}>
        {isSecurity ? (
          <ShieldCheck color={colors.warning[700]} size={17} />
        ) : incoming ? (
          <ArrowDownLeft color={colors.success[700]} size={17} />
        ) : (
          <ArrowUpRight color={colors.primary[600]} size={17} />
        )}
      </View>
      <View style={styles.copy}>
        <View style={styles.titleRow}>
          <Text style={styles.title}>{item.title}</Text>
          {!item.read ? <View style={styles.unreadDot} /> : null}
        </View>
        <Text style={styles.body}>{item.body}</Text>
        <Text style={styles.time}>{notificationTime(item.created_at)}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { backgroundColor: colors.neutral[50], flex: 1 },
  content: { paddingHorizontal: 20, paddingBottom: 40 },
  header: { alignItems: 'center', flexDirection: 'row', gap: 14 },
  back: { alignItems: 'center', height: 40, justifyContent: 'center', width: 26 },
  title: { color: colors.primary[900], flex: 1, fontFamily: 'System', fontSize: 25, fontWeight: '500' },
  manageLink: { color: colors.primary[500], fontFamily: 'System', fontSize: 12, fontWeight: '800' },
  emptyWrap: { alignItems: 'center', marginTop: 60 },
  emptyIcon: { alignItems: 'center', backgroundColor: colors.primary[50], borderRadius: 30, height: 60, justifyContent: 'center', width: 60 },
  emptyTitle: { color: colors.neutral[900], fontFamily: 'System', fontSize: 16, fontWeight: '800', marginTop: 16 },
  emptyBody: { color: colors.neutral[500], fontFamily: 'System', fontSize: 12, lineHeight: 18, marginTop: 8, maxWidth: 290, textAlign: 'center' },
  card: { backgroundColor: colors.neutral[0], borderColor: colors.neutral[100], borderRadius: radii.md, borderWidth: 1, marginTop: 22, paddingHorizontal: 14 },
  row: { alignItems: 'flex-start', borderBottomColor: colors.neutral[100], borderBottomWidth: 1, flexDirection: 'row', gap: 11, paddingVertical: 14 },
  rowBorder: { borderBottomColor: colors.neutral[100], borderBottomWidth: 1 },
  icon: { alignItems: 'center', borderRadius: 12, height: 34, justifyContent: 'center', width: 34 },
  iconIn: { backgroundColor: colors.success[50] },
  iconOut: { backgroundColor: colors.primary[50] },
  iconSecurity: { backgroundColor: colors.warning[50] },
  copy: { flex: 1 },
  titleRow: { alignItems: 'center', flexDirection: 'row', gap: 7 },
  title: { color: colors.neutral[900], fontFamily: 'System', fontSize: 13, fontWeight: '800' },
  unreadDot: { backgroundColor: colors.primary[500], borderRadius: 4, height: 8, width: 8 },
  body: { color: colors.neutral[500], fontFamily: 'System', fontSize: 11, lineHeight: 16, marginTop: 4 },
  time: { color: colors.neutral[400], fontFamily: 'System', fontSize: 10, marginTop: 6 },
  readNote: { alignItems: 'center', flexDirection: 'row', gap: 6, justifyContent: 'center', marginTop: 14 },
  readNoteText: { color: colors.neutral[500], fontFamily: 'System', fontSize: 11 },
  emptyText: { color: colors.neutral[500], fontFamily: 'System', fontSize: 13, marginTop: 40, textAlign: 'center' },
});
