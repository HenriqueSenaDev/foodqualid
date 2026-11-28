import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback } from 'react';
import { BackHandler, StyleSheet, View } from 'react-native';

import { AppHeader } from '@/components/app-header';
import { EmployeeBottomNav } from '@/components/employee-bottom-nav';
import { SecondaryHeader } from '@/components/secondary-header';
import { UnderConstruction } from '@/components/under-construction';
import { colors } from '@/constants/colors';

export default function LabelsScreen() {
  const router = useRouter();
  const { id: companyId, companyName } = useLocalSearchParams<{
    id: string;
    companyName?: string;
  }>();

  const handleBack = useCallback(() => {
    router.replace({
      pathname: '/home',
      params: {
        role: 'EMPLOYEE',
        id: companyId,
        ...(companyName ? { companyName } : {}),
      },
    });
  }, [router, companyId, companyName]);

  useFocusEffect(
    useCallback(() => {
      const subscription = BackHandler.addEventListener(
        'hardwareBackPress',
        () => {
          handleBack();
          return true;
        },
      );
      return () => subscription.remove();
    }, [handleBack]),
  );

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      <AppHeader />
      <SecondaryHeader
        companyName={companyName}
        title="Etiquetas"
        onBack={handleBack}
      />
      <View style={styles.content}>
        <UnderConstruction />
      </View>
      <EmployeeBottomNav
        activeTab="labels"
        companyId={companyId}
        companyName={companyName}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: colors.surface, flex: 1 },
  content: { alignItems: 'center', flex: 1, justifyContent: 'center' },
});
