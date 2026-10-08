import Stack from 'expo-router/js-stack';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect } from 'react';
import 'react-native-reanimated';

import { colors } from '@/constants/colors';
import { setLogoutHandler } from '@/lib/http-client';

export default function RootLayout() {
  const router = useRouter();

  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(colors.brandDeep);
  }, []);

  useEffect(() => {
    setLogoutHandler(() => {
      router.replace('/login');
    });
  }, [router]);

  return (
    <>
      <Stack
        screenOptions={{
          headerShown: false,
          animation: 'none',
          detachPreviousScreen: false,
          cardStyle: { backgroundColor: colors.surface, flex: 1 },
        }}
      />
      <StatusBar style="light" />
    </>
  );
}
