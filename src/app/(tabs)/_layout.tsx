import Ionicons from '@expo/vector-icons/Ionicons';
import { Redirect, Tabs } from 'expo-router';
import type { ComponentProps } from 'react';

import { useHouse } from '../../store/house-store';
import { colors, font } from '../../theme';

type IconName = ComponentProps<typeof Ionicons>['name'];

const icons: Record<string, [IconName, IconName]> = {
  home: ['home', 'home-outline'],
  chores: ['checkbox', 'checkbox-outline'],
  expenses: ['wallet', 'wallet-outline'],
  bills: ['document-text', 'document-text-outline'],
  house: ['people', 'people-outline'],
};

export default function TabLayout() {
  const { currentUser } = useHouse();
  // Not in a house (logged out, left, or removed by the admin): back to the start.
  if (!currentUser?.houseId) return <Redirect href="/" />;

  return (
    <Tabs
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.coral,
        tabBarInactiveTintColor: colors.inkFaint,
        tabBarLabelStyle: { fontFamily: font.medium, fontSize: 11 },
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.line },
        sceneStyle: { backgroundColor: colors.cream },
        tabBarIcon: ({ color, focused }) => {
          const [active, inactive] = icons[route.name] ?? icons.home;
          return <Ionicons name={focused ? active : inactive} size={24} color={color as string} />;
        },
      })}
    >
      <Tabs.Screen name="home" options={{ title: 'Home' }} />
      <Tabs.Screen name="chores" options={{ title: 'Chores' }} />
      <Tabs.Screen name="expenses" options={{ title: 'Expenses' }} />
      <Tabs.Screen name="bills" options={{ title: 'Bills' }} />
      <Tabs.Screen name="house" options={{ title: 'House' }} />
    </Tabs>
  );
}
