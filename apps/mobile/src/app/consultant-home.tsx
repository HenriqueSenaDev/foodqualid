import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { CompanyCard } from '@/components/company-card';
import { Logo } from '@/components/logo';
import { Spinner } from '@/components/spinner';
import { Toast } from '@/components/toast';
import { colors } from '@/constants/colors';
import { CompanyListItem, listCompanies } from '@/lib/companies';
import { ApiError } from '@/lib/http-client';

type ScreenState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'success'; companies: CompanyListItem[] };

export default function ConsultantHomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { created } = useLocalSearchParams<{ created?: string }>();
  const [dismissedCreated, setDismissedCreated] = useState<string | null>(null);
  const isToastVisible = Boolean(created) && created !== dismissedCreated;

  const handleDismissToast = useCallback(
    () => setDismissedCreated(created ?? null),
    [created],
  );

  const [state, setState] = useState<ScreenState>({ status: 'loading' });

  const fetchCompanies = useCallback(async () => {
    setState({ status: 'loading' });

    try {
      const companies = await listCompanies();
      setState({ status: 'success', companies });
    } catch (error) {
      const message =
        error instanceof ApiError
          ? error.message
          : 'Não foi possível carregar as empresas. Tente novamente.';
      setState({ status: 'error', message });
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void fetchCompanies();
    }, [fetchCompanies]),
  );

  const renderHeader = () => (
    <View style={styles.titleRow}>
      <Text style={styles.title}>EMPRESAS</Text>
      <Button
        label="Nova empresa"
        onPress={() => router.push('/create-company')}
        icon={
          <MaterialCommunityIcons
            name="plus"
            size={18}
            color={colors.brandDeep}
          />
        }
      />
    </View>
  );

  const renderEmpty = () => (
    <View style={styles.emptyContainer}>
      <MaterialCommunityIcons
        name="office-building-outline"
        size={48}
        color={colors.textDarkMuted}
      />
      <Text style={styles.emptyText}>Nenhuma empresa cadastrada ainda.</Text>
    </View>
  );

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      <View style={[styles.header, { paddingTop: insets.top }]}>
        <View style={styles.headerContent}>
          <Logo size={24} />
        </View>
      </View>

      {state.status === 'loading' ? (
        <View style={styles.centeredContainer}>
          {renderHeader()}
          <View style={styles.spinnerContainer}>
            <Spinner size="large" />
          </View>
        </View>
      ) : state.status === 'error' ? (
        <View style={styles.centeredContainer}>
          {renderHeader()}
          <View style={styles.errorContainer}>
            <MaterialCommunityIcons
              name="alert-circle-outline"
              size={48}
              color={colors.danger}
            />
            <Text style={styles.errorText}>{state.message}</Text>
            <Button
              label="Tentar novamente"
              variant="outline"
              onPress={fetchCompanies}
            />
          </View>
        </View>
      ) : (
        <FlatList
          data={state.companies}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Ver equipe de ${item.name}`}
              onPress={() =>
                router.push({
                  pathname: '/employees',
                  params: { companyId: item.id },
                })
              }
            >
              <CompanyCard name={item.name} address={item.address} />
            </Pressable>
          )}
          ListHeaderComponent={renderHeader}
          ListEmptyComponent={renderEmpty}
          contentContainerStyle={[
            styles.listContent,
            { paddingBottom: Math.max(48, insets.bottom + 24) },
          ]}
          showsVerticalScrollIndicator={false}
        />
      )}

      <Toast
        message="Empresa cadastrada com sucesso"
        visible={isToastVisible}
        onDismiss={handleDismissToast}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: colors.surface,
    flex: 1,
  },
  header: {
    backgroundColor: colors.brandDeep,
  },
  headerContent: {
    height: 70,
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  centeredContainer: {
    flex: 1,
  },
  titleRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 16,
  },
  title: {
    color: colors.brandDeep,
    fontSize: 14,
    fontWeight: '500',
    letterSpacing: 0.8,
  },
  listContent: {
    flexGrow: 1,
  },
  spinnerContainer: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
  },
  errorContainer: {
    alignItems: 'center',
    flex: 1,
    gap: 12,
    justifyContent: 'center',
    paddingHorizontal: 30,
  },
  errorText: {
    color: colors.danger,
    fontSize: 13,
    lineHeight: 18,
    textAlign: 'center',
  },
  emptyContainer: {
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 30,
    paddingTop: 60,
  },
  emptyText: {
    color: colors.textDarkMuted,
    fontSize: 13,
    textAlign: 'center',
  },
});
