import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useRef, useState } from 'react';
import { BackHandler, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppHeader } from '@/components/app-header';
import { ChecklistCategoriesSection } from '@/components/checklists/checklist-categories-section';
import { ChecklistHistorySection, ChecklistSectionHandle } from '@/components/checklists/checklist-history-section';
import { CompanyBottomNav } from '@/components/company-bottom-nav';
import { EmployeeBottomNav } from '@/components/employee-bottom-nav';
import { SecondaryHeader } from '@/components/secondary-header';
import { Toast } from '@/components/toast';
import { UnderConstruction } from '@/components/under-construction';
import { colors } from '@/constants/colors';
import { CONSULTANT_SUCCESS_MESSAGES } from '@/constants/success-messages';
import { useRouteToast } from '@/lib/use-route-toast';

const TOAST_MESSAGES = {
  checklistUpdated: CONSULTANT_SUCCESS_MESSAGES.checklistUpdated,
  checklistCreated: 'Checklist registrado com sucesso',
  created: 'Categoria cadastrada com sucesso',
} as const;

export default function ChecklistCategoriesScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    id: companyId,
    companyName: companyNameParam,
    address: addressParam,
    companyAddress: companyAddressParam,
    role,
  } = useLocalSearchParams<{
    id: string;
    companyName?: string;
    address?: string;
    companyAddress?: string;
    role?: string;
  }>();

  const [loadedCompanyName, setLoadedCompanyName] = useState<string | undefined>();
  const toast = useRouteToast(TOAST_MESSAGES);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const historyRef = useRef<ChecklistSectionHandle>(null);
  const categoriesRef = useRef<ChecklistSectionHandle>(null);
  const currentCompanyName = loadedCompanyName || companyNameParam || undefined;
  const isEmployee = role === 'EMPLOYEE';

  const handleBack = useCallback(() => {
    router.replace(isEmployee
      ? { pathname: '/home', params: { role: 'EMPLOYEE', id: companyId, ...(companyNameParam ? { companyName: companyNameParam } : {}) } }
      : '/consultant-home');
  }, [router, isEmployee, companyId, companyNameParam]);

  useFocusEffect(useCallback(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      handleBack();
      return true;
    });
    return () => subscription.remove();
  }, [handleBack]));

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      await Promise.all([historyRef.current?.refresh(), categoriesRef.current?.refresh()]);
    } finally {
      setIsRefreshing(false);
    }
  }, []);

  if (isEmployee) {
    return (
      <View style={styles.screen}>
        <StatusBar style="light" />
        <AppHeader />
        <SecondaryHeader companyName={companyNameParam} title="Checklists" onBack={handleBack} showBackButton={false} />
        <View style={styles.underConstruction}><UnderConstruction /></View>
        <EmployeeBottomNav activeTab="labels" companyId={companyId} companyName={companyNameParam} />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      <AppHeader />
      <SecondaryHeader companyName={currentCompanyName} title="Checklists" onBack={handleBack} showBackButton={false} />
      <ScrollView
        contentContainerStyle={[styles.listContent, { paddingBottom: Math.max(16, insets.bottom + 8) }]}
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={() => void handleRefresh()} tintColor={colors.brandDeep} colors={[colors.brandDeep]} />}
        showsVerticalScrollIndicator={false}
      >
        <ChecklistHistorySection ref={historyRef} companyId={companyId} companyName={currentCompanyName} />
        <ChecklistCategoriesSection ref={categoriesRef} companyId={companyId} companyName={currentCompanyName} onCompanyName={setLoadedCompanyName} />
      </ScrollView>
      {companyId ? (
        <CompanyBottomNav
          companyId={companyId}
          companyName={currentCompanyName}
          companyAddress={companyAddressParam ?? addressParam}
          activeTab="checklists"
        />
      ) : null}
      <Toast
        message={toast.message}
        visible={toast.visible}
        onDismiss={toast.dismiss}
        aboveBottomNavigation
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: colors.surface, flex: 1 },
  underConstruction: { alignItems: 'center', flex: 1, justifyContent: 'center' },
  listContent: { flexGrow: 1 },
});
