import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppHeader } from '@/components/app-header';
import { Button } from '@/components/button';
import { ModuleBottomNav } from '@/components/module-bottom-nav';
import { SecondaryHeader } from '@/components/secondary-header';
import { colors } from '@/constants/colors';
import { listUserTrainingCompanies } from '@/lib/trainings';

type State =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'success'; companies: { id: string; name: string }[] };

export default function OwnerTrainingsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [state, setState] = useState<State>({ status: 'loading' });
  const [isRefreshing, setIsRefreshing] = useState(false);
  const version = useRef(0);

  const fetchCompanies = useCallback(async () => {
    const current = ++version.current;
    setState((prev) => (prev.status === 'success' ? prev : { status: 'loading' }));

    try {
      const companies = await listUserTrainingCompanies();
      if (current === version.current) {
        setState({ status: 'success', companies });
      }
    } catch (error) {
      if (current === version.current) {
        setState({
          status: 'error',
          message:
            error instanceof Error
              ? error.message
              : 'Não foi possível carregar as empresas. Tente novamente.',
        });
      }
    }
  }, []);

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      await fetchCompanies();
    } finally {
      setIsRefreshing(false);
    }
  }, [fetchCompanies]);

  const handleBack = useCallback(() => {
    router.replace({ pathname: '/home', params: { role: 'OWNER' } });
  }, [router]);

  useFocusEffect(
    useCallback(() => {
      void fetchCompanies();

      if (Platform.OS === 'android') {
        const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
          handleBack();
          return true;
        });
        return () => subscription.remove();
      }
    }, [fetchCompanies, handleBack]),
  );

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      <AppHeader />
      <SecondaryHeader title="Treinamentos da minha empresa" onBack={handleBack} />

      {state.status === 'loading' ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.brandDeep} />
          <Text style={styles.mutedText}>Carregando empresas...</Text>
        </View>
      ) : state.status === 'error' ? (
        <View style={styles.centered}>
          <MaterialCommunityIcons name="alert-circle-outline" size={48} color={colors.danger} />
          <Text accessibilityRole="alert" style={styles.errorText}>
            {state.message}
          </Text>
          <Button label="Tentar novamente" variant="outline-dark" onPress={fetchCompanies} />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={[
            styles.content,
            { paddingBottom: Math.max(32, insets.bottom + 16) },
          ]}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={handleRefresh}
              tintColor={colors.brandDeep}
              colors={[colors.brandDeep]}
            />
          }
          showsVerticalScrollIndicator={false}
        >
          {state.companies.length === 0 ? (
            <Text style={styles.emptyText}>Nenhuma empresa disponível.</Text>
          ) : (
            state.companies.map((company) => (
              <Pressable
                key={company.id}
                accessibilityRole="button"
                accessibilityLabel={`Ver treinamentos de ${company.name}`}
                style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
                onPress={() =>
                  router.push({
                    pathname: '/companies/[id]/trainings',
                    params: {
                      id: company.id,
                      companyName: company.name,
                      userRole: 'OWNER',
                    },
                  } as never)
                }
              >
                <Text style={styles.companyName}>{company.name}</Text>
                <MaterialCommunityIcons
                  name="chevron-right"
                  size={24}
                  color={colors.brandDeep}
                />
              </Pressable>
            ))
          )}

          <Button
            label="Voltar ao início"
            variant="outline-dark"
            onPress={handleBack}
            style={styles.backButton}
          />
        </ScrollView>
      )}

      <ModuleBottomNav activeTab="trainings" userRole="OWNER" />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: colors.surface,
    flex: 1,
  },
  content: {
    gap: 12,
    paddingHorizontal: 20,
    paddingTop: 20,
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
  card: {
    alignItems: 'center',
    backgroundColor: colors.white,
    borderColor: '#E8E8E8',
    borderRadius: 8,
    borderWidth: 1,
    elevation: 2,
    flexDirection: 'row',
    gap: 12,
    justifyContent: 'space-between',
    minHeight: 56,
    paddingHorizontal: 16,
    paddingVertical: 14,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
  },
  cardPressed: {
    opacity: 0.85,
  },
  companyName: {
    color: colors.textDark,
    flex: 1,
    flexWrap: 'wrap',
    fontSize: 15,
    fontWeight: '600',
  },
  emptyText: {
    color: colors.textDarkMuted,
    fontSize: 14,
    textAlign: 'center',
    paddingVertical: 32,
  },
  backButton: {
    marginTop: 8,
  },
});

