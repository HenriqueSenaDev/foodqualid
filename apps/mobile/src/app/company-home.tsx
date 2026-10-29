import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useCallback, useState } from 'react';
import { BackHandler, StyleSheet, View } from 'react-native';

import { AppHeader } from '@/components/app-header';
import { ArchiveCompanyModal } from '@/components/archive-company-modal';
import { CompanyBottomNav } from '@/components/company-bottom-nav';
import { CompanyHeader } from '@/components/company-header';
import { EditCompanyModal } from '@/components/edit-company-modal';
import { colors } from '@/constants/colors';
import { CompanyListItem, listCompanies } from '@/lib/companies';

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
  const [addressState, setAddressState] = useState<string | null>(address || null);

  useEffect(() => {
    if (address) {
      setAddressState(address);
    }
  }, [address]);

  useFocusEffect(
    useCallback(() => {
      if (!addressState && id) {
        void listCompanies()
          .then((companies) => {
            const found = companies.find((c) => c.id === id);
            if (found?.address) {
              setAddressState(found.address);
            }
          })
          .catch(() => {});
      }
    }, [id, addressState]),
  );

  const displayName = updatedData?.name ?? name ?? '';
  const displayAddress = updatedData
    ? updatedData.address || null
    : addressState || null;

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
    router.replace('/consultant-home');
  }, [router]);

  const handleSaved = useCallback(
    (updated: CompanyListItem) => {
      setUpdatedData({ name: updated.name, address: updated.address });
      setAddressState(updated.address || null);
      setEditVisible(false);
      router.setParams({ name: updated.name, address: updated.address ?? '' });
    },
    [router],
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

      <View style={styles.content} />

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
