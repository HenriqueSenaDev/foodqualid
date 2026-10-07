import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ArchiveCompanyModal } from '@/components/archive-company-modal';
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

  const [archiveVisible, setArchiveVisible] = useState(false);

  const handleBack = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
      return;
    }

    router.replace('/consultant-home');
  }, [router]);

  const handleArchived = useCallback(() => {
    setArchiveVisible(false);
    router.replace('/consultant-home');
  }, [router]);

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      <CompanyHeader
        name={name ?? ''}
        address={address || null}
        onBack={handleBack}
        onArchive={() => setArchiveVisible(true)}
      />

      <View style={styles.content} />

      <CompanyBottomNav activeTab="home" />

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
