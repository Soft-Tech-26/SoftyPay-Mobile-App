import { useEffect, useState } from 'react';
import { Tabs } from 'expo-router';
import { Activity, CircleUserRound, Home, LineChart, QrCode, WalletCards } from 'lucide-react-native';
import { FloatingDock } from '@/components/FloatingDock';
import { colors } from '@/constants/theme';
import { fetchOwnProfile, type AccountType } from '@/lib/profile';

export default function TabsLayout() {
  const [accountType, setAccountType] = useState<AccountType>('user');

  useEffect(() => {
    let cancelled = false;
    fetchOwnProfile().then((profile) => {
      if (!cancelled && profile?.account_type) setAccountType(profile.account_type);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <Tabs
      tabBar={(props) => <FloatingDock {...props} />}
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary[500],
        tabBarInactiveTintColor: colors.neutral[400],
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Home', tabBarIcon: ({ color, size }) => <Home color={color} size={size} /> }} />
      {accountType === 'transporter' ? (
        <Tabs.Screen name="analysis" options={{ title: 'Analysis', tabBarIcon: ({ color, size }) => <LineChart color={color} size={size} /> }} />
      ) : null}
      <Tabs.Screen name="activity" options={{ title: 'Activity', tabBarIcon: ({ color, size }) => <Activity color={color} size={size} /> }} />
      <Tabs.Screen name="scan" options={{ title: 'Scan', tabBarIcon: ({ color, size }) => <QrCode color={color} size={size} /> }} />
      <Tabs.Screen name="wallet" options={{ title: 'Wallet', tabBarIcon: ({ color, size }) => <WalletCards color={color} size={size} /> }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarIcon: ({ color, size }) => <CircleUserRound color={color} size={size} /> }} />
    </Tabs>
  );
}
