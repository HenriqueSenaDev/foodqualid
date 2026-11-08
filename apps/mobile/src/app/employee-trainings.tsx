import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  Platform,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { AppHeader } from '@/components/app-header';
import { Button } from '@/components/button';
import { ModuleBottomNav } from '@/components/module-bottom-nav';
import { SecondaryHeader } from '@/components/secondary-header';
import { TrainingReaderList } from '@/components/training-reader';
import { colors } from '@/constants/colors';
import { listUserTrainingCompanies } from '@/lib/trainings';

type State =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'success'; company: { id: string; name: string } | null };

export default function EmployeeTrainingsScreen() {
  const router = useRouter();
  const [state, setState] = useState<State>({ status: 'loading' });
  const version = useRef(0);

  const fetchCompany = useCallback(async () => {
    const current = ++version.current;
    setState({ status: 'loading' });

    try {
      const companies = await listUserTrainingCompanies();
      if (current === version.current) {
        setState({
          status: 'success',
          company: companies[0] ?? null,
        });
      }
    } catch (error) {
      if (current === version.current) {
        setState({
          status: 'error',
          message:
            error instanceof Error
              ? error.message
              : 'Não foi possível carregar suas informações. Tente novamente.',
        });
      }
    }
  }, []);

  const handleBack = useCallback(() => {
    router.replace({ pathname: '/home', params: { role: 'EMPLOYEE' } });
  }, [router]);

  useFocusEffect(
    useCallback(() => {
      void fetchCompany();

      if (Platform.OS === 'android') {
        const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
          handleBack();
          return true;
        });
        return () => subscription.remove();
      }
    }, [fetchCompany, handleBack]),
  );

  if (state.status === 'success' && state.company) {
    return (
      <TrainingReaderList
        companyId={state.company.id}
        companyName={state.company.name}
        userRole="EMPLOYEE"
        onBack={handleBack}
      />
    );
  }

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      <AppHeader />
      <SecondaryHeader title="Meus Treinamentos" onBack={handleBack} />

      {state.status === 'loading' ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.brandDeep} />
          <Text style={styles.mutedText}>Carregando treinamentos...</Text>
        </View>
      ) : state.status === 'error' ? (
        <View style={styles.centered}>
          <MaterialCommunityIcons name="alert-circle-outline" size={48} color={colors.danger} />
          <Text accessibilityRole="alert" style={styles.errorText}>
            {state.message}
          </Text>
          <Button label="Tentar novamente" variant="outline-dark" onPress={fetchCompany} />
        </View>
      ) : (
        <View style={styles.centered}>
          <MaterialCommunityIcons name="information-outline" size={48} color={colors.textDarkMuted} />
          <Text style={styles.emptyText}>
            Nenhuma empresa vinculada ao seu usuário no momento.
          </Text>
          <Button label="Voltar ao início" variant="outline-dark" onPress={handleBack} />
        </View>
      )}

      <ModuleBottomNav activeTab="trainings" userRole="EMPLOYEE" />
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
  mutedText: {
    color: colors.textDarkMuted,
    fontSize: 13,
  },
  errorText: {
    color: colors.danger,
    fontSize: 13,
    lineHeight: 18,
    textAlign: 'center',
  },
  emptyText: {
    color: colors.textDarkMuted,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
  },
});

