import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useState } from 'react';
import { BackHandler, StyleSheet, View } from 'react-native';

import { AppHeader } from '@/components/app-header';
import { ArchiveCompanyModal } from '@/components/archive-company-modal';
import { CompanyBottomNav } from '@/components/company-bottom-nav';
import { EditCompanyModal } from '@/components/edit-company-modal';
import { SecondaryHeader } from '@/components/secondary-header';
import { colors } from '@/constants/colors';
import { CompanyListItem } from '@/lib/companies';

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

  const displayName = updatedData?.name ?? name ?? '';
  const displayAddress = updatedData
    ? updatedData.address || null
    : address || null;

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
      setEditVisible(false);
      router.setParams({ name: updated.name, address: updated.address ?? '' });
    },
    [router],
  );

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      <AppHeader />
      <SecondaryHeader
        companyName={displayName}
        title="Início"
        subtitle={displayAddress}
        onBack={handleBack}
        onEdit={() => setEditVisible(true)}
        onArchive={() => setArchiveVisible(true)}
      />

      <View style={styles.content} />

      <CompanyBottomNav activeTab="home" companyId={id} companyName={displayName} />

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
