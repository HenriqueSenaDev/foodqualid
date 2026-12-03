import { CompanyAlertsPanel } from '@/components/dashboard/company-alerts';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useState } from 'react';
import { BackHandler, ScrollView, StyleSheet, View } from 'react-native';

import { AppHeader } from '@/components/app-header';
import { ArchiveCompanyModal } from '@/components/archive-company-modal';
import { CompanyBottomNav } from '@/components/company-bottom-nav';
import { CompanyHeader } from '@/components/company-header';
import { EditCompanyModal } from '@/components/edit-company-modal';
import { Toast } from '@/components/toast';
import { colors } from '@/constants/colors';
import { CONSULTANT_SUCCESS_MESSAGES } from '@/constants/success-messages';
import { CompanyListItem, listCompanies } from '@/lib/companies';
import { useRouteToast } from '@/lib/use-route-toast';

const TOAST_MESSAGES = {
  updated: CONSULTANT_SUCCESS_MESSAGES.companyUpdated,
};

type CompanyHomeParams = {
  id: string;
  name: string;
  address?: string;
};

export default function CompanyHomeScreen() {
  const router = useRouter();
  const { id, name, address } = useLocalSearchParams<CompanyHomeParams>();

  const [editVisible, setEditVisible] = useState(false);
  const [archiveVisible, setArchiveVisible] = useState(false);
  const [updatedData, setUpdatedData] = useState<{
    name: string;
    address?: string | null;
  } | null>(null);
  const [fetchedAddress, setFetchedAddress] = useState<string | null>(null);
  const toast = useRouteToast(TOAST_MESSAGES);
  const showToast = toast.show;

  useFocusEffect(
    useCallback(() => {
      if (!address && !fetchedAddress && id) {
        void listCompanies()
          .then((companies) => {
            const found = companies.find((c) => c.id === id);
            if (found?.address) {
              setFetchedAddress(found.address);
            }
          })
          .catch(() => {});
      }
    }, [id, address, fetchedAddress]),
  );

  const displayName = updatedData?.name ?? name ?? '';
  const displayAddress =
    updatedData?.address ?? address ?? fetchedAddress ?? null;

  const handleBack = useCallback(() => {
    router.dismissTo('/consultant-home');
  }, [router]);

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

  const handleArchived = useCallback(() => {
    setArchiveVisible(false);
    router.replace({
      pathname: '/consultant-home',
      params: { archived: Date.now().toString() },
    });
  }, [router]);

  const handleSaved = useCallback(
    (updated: CompanyListItem) => {
      setUpdatedData({ name: updated.name, address: updated.address });
      setFetchedAddress(updated.address || null);
      setEditVisible(false);
      router.setParams({ name: updated.name, address: updated.address ?? '' });
      showToast('updated');
    },
    [router, showToast],
  );

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      <AppHeader />
      <CompanyHeader
        name={displayName}
        address={displayAddress}
        onBack={handleBack}
        onEdit={() => setEditVisible(true)}
        onArchive={() => setArchiveVisible(true)}
      />

      <ScrollView style={styles.content}>
        <CompanyAlertsPanel companyId={id} />
      </ScrollView>

      <CompanyBottomNav
        activeTab="home"
        companyId={id}
        companyName={displayName}
        companyAddress={displayAddress}
      />

      <EditCompanyModal
        visible={editVisible}
        companyId={id}
        onCancel={() => setEditVisible(false)}
        onSaved={handleSaved}
      />

      <ArchiveCompanyModal
        visible={archiveVisible}
        companyId={id}
        onCancel={() => setArchiveVisible(false)}
        onArchived={handleArchived}
      />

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
  screen: {
    backgroundColor: colors.surface,
    flex: 1,
  },
  content: {
    flex: 1,
  },
});