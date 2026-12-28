import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Bell, CircleUserRound, Home, LineChart, QrCode, WalletCards } from 'lucide-react-native';
import { colors, radii } from '@/constants/theme';

const labels: Record<string, string> = {
  index: 'Home',
  analysis: 'Analysis',
  activity: 'Activity',
  scan: 'Scan',
  wallet: 'Wallet',
  profile: 'Profile',
};

type IconProps = { color: string; size: number };

function DockIcon({ routeName, color, size }: IconProps & { routeName: string }) {
  if (routeName === 'analysis') return <LineChart color={color} size={size} strokeWidth={2.2} />;
  if (routeName === 'activity') return <Bell color={color} size={size} strokeWidth={2.2} />;
  if (routeName === 'scan') return <QrCode color={color} size={size} strokeWidth={2.2} />;
  if (routeName === 'wallet') return <WalletCards color={color} size={size} strokeWidth={2.2} />;
  if (routeName === 'profile') return <CircleUserRound color={color} size={size} strokeWidth={2.2} />;
  return <Home color={color} size={size} strokeWidth={2.2} />;
}

type FloatingDockProps = {
  state: { index: number; routes: Array<{ key: string; name: string }> };
  descriptors: Record<string, { options?: { tabBarAccessibilityLabel?: string } }>;
  navigateToTab: (routeKey: string) => void;
};

export function FloatingDock({ state, descriptors, navigateToTab }: FloatingDockProps) {
  return (
    <View pointerEvents="box-none" style={styles.wrapper}>
      <View style={styles.dock}>
        {state.routes.map((route, index) => {
          const focused = state.index === index;
          const color = focused ? colors.primary[500] : colors.neutral[400];
          const isScan = route.name === 'scan';
          const options = descriptors[route.key]?.options;

          return (
            <Pressable
              accessibilityLabel={options?.tabBarAccessibilityLabel ?? labels[route.name]}
              accessibilityRole="tab"
              accessibilityState={focused ? { selected: true } : {}}
              key={route.key}
              onPress={() => navigateToTab(route.key)}
              style={[styles.item, focused && styles.activeItem, isScan && styles.scanItem]}
            >
              <DockIcon color={isScan ? colors.neutral[0] : color} routeName={route.name} size={isScan ? 24 : 20} />
              {!isScan && focused ? <Text style={styles.label}>{labels[route.name]}</Text> : null}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    bottom: 0,
    left: 0,
    paddingBottom: 12,
    paddingHorizontal: 16,
    position: 'absolute',
    right: 0,
  },
  dock: {
    alignItems: 'center',
    alignSelf: 'center',
    backgroundColor: 'rgba(255,255,255,0.96)',
    borderColor: colors.neutral[100],
    borderRadius: radii.pill,
    borderWidth: 1,
    elevation: 14,
    flexDirection: 'row',
    gap: 4,
    justifyContent: 'space-between',
    maxWidth: 398,
    paddingHorizontal: 8,
    paddingVertical: 8,
    shadowColor: '#12376B',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.14,
    shadowRadius: 24,
    width: '100%',
  },
  item: {
    alignItems: 'center',
    borderRadius: radii.pill,
    flex: 1,
    flexDirection: 'row',
    gap: 6,
    justifyContent: 'center',
    minHeight: 48,
    paddingHorizontal: 8,
  },
  activeItem: {
    backgroundColor: colors.primary[50],
    flex: 1.35,
  },
  scanItem: {
    backgroundColor: colors.primary[500],
    borderColor: colors.neutral[0],
    borderRadius: 28,
    elevation: 8,
    flex: 0,
    height: 56,
    marginTop: -22,
    paddingHorizontal: 16,
    shadowColor: colors.primary[500],
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 14,
    width: 56,
  },
  label: {
    color: colors.primary[500],
    fontFamily: 'System',
    fontSize: 11,
    fontWeight: '700',
  },
});
