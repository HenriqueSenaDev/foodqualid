import { useRouter, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import 'react-native-reanimated';

import { colors } from '@/constants/colors';
import { setLogoutHandler } from '@/lib/http-client';

export default function RootLayout() {
  const router = useRouter();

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
          contentStyle: { backgroundColor: colors.brandDeep },
        }}
      />
      <StatusBar style="light" />
    </>
  );
}
