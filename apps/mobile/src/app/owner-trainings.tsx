import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View } from 'react-native';

import { AppHeader } from '@/components/app-header';
import { Button } from '@/components/button';
import { OwnerBottomNav } from '@/components/owner-bottom-nav';
import { SecondaryHeader } from '@/components/secondary-header';
import { TrainingReaderList } from '@/components/training-reader-list';
import { colors } from '@/constants/colors';

export default function OwnerTrainingsScreen() {
  const router = useRouter();
  const { id: companyId, companyName } = useLocalSearchParams<{
    id?: string;
    companyName?: string;
  }>();

  const handleBack = () => {
    router.replace({ pathname: '/home', params: { role: 'OWNER' } });
  };

  if (companyId) {
    return (
      <TrainingReaderList
        companyId={companyId}
        companyName={companyName}
        userRole="OWNER"
        onBack={handleBack}
      />
    );
  }

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      <AppHeader />
      <SecondaryHeader title="Treinamentos da minha empresa" onBack={handleBack} showBackButton={false} />
      <View style={styles.centered}>
        <Text style={styles.emptyText}>Nenhuma empresa selecionada.</Text>
        <Button label="Voltar ao início" variant="outline-dark" onPress={handleBack} />
      </View>
      <OwnerBottomNav activeTab="trainings" />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: colors.surface,
    flex: 1,
  },
  centered: {
    alignItems: 'center',
    flex: 1,
    gap: 12,
    justifyContent: 'center',
    paddingHorizontal: 30,
  },
  emptyText: {
    color: colors.textDarkMuted,
    fontSize: 14,
    textAlign: 'center',
  },
});
