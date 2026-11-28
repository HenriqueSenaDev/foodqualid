import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View } from 'react-native';

import { AppHeader } from '@/components/app-header';
import { Button } from '@/components/button';
import { EmployeeBottomNav } from '@/components/employee-bottom-nav';
import { SecondaryHeader } from '@/components/secondary-header';
import { TrainingReaderList } from '@/components/training-reader-list';
import { colors } from '@/constants/colors';

export default function EmployeeTrainingsScreen() {
  const router = useRouter();
  const { id: companyId, companyName } = useLocalSearchParams<{
    id?: string;
    companyName?: string;
  }>();

  const handleBack = () => {
    router.replace({
      pathname: '/home',
      params: {
        role: 'EMPLOYEE',
        ...(companyId ? { id: companyId } : {}),
        ...(companyName ? { companyName } : {}),
      },
    });
  };

  if (companyId) {
    return (
      <TrainingReaderList
        companyId={companyId}
        companyName={companyName}
        userRole="EMPLOYEE"
        onBack={handleBack}
      />
    );
  }

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      <AppHeader />
      <SecondaryHeader title="Meus Treinamentos" onBack={handleBack} showBackButton={false} />
      <View style={styles.centered}>
        <Text style={styles.emptyText}>Nenhuma empresa vinculada ao seu usuário no momento.</Text>
        <Button label="Voltar ao início" variant="outline-dark" onPress={handleBack} />
      </View>
      <EmployeeBottomNav activeTab="trainings" />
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
