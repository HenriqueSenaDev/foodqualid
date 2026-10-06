import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback } from 'react';
import { StyleSheet, View } from 'react-native';

import { CompanyBottomNav } from '@/components/company-bottom-nav';
import { CompanyHeader } from '@/components/company-header';
import { colors } from '@/constants/colors';

type CompanyHomeParams = {
  id: string;
  name: string;
  address?: string;
};

export default function CompanyHomeScreen() {
  const router = useRouter();
  const { id, name, address } = useLocalSearchParams<CompanyHomeParams>();

  const handleBack = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
      return;
    }

    router.replace('/consultant-home');
  }, [router]);

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      <CompanyHeader name={name ?? ''} address={address || null} onBack={handleBack} />

      <View style={styles.content} />

      <CompanyBottomNav activeTab="home" companyId={id} companyName={name} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: colors.surface,
    flex: 1,
  },
  content: {
    flex: 1,
  },
});
