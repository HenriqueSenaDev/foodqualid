import { CompanyAlertsPanel } from '@/components/dashboard/company-alerts';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppHeader } from '@/components/app-header';
import { ArchivedCompanyCard } from '@/components/archived-company-card';
import { Button } from '@/components/button';
import { CompanyCard } from '@/components/company-card';
import { Spinner } from '@/components/spinner';
import { UnarchiveCompanyModal } from '@/components/unarchive-company-modal';
import { Toast } from '@/components/toast';
import { colors } from '@/constants/colors';
import { CONSULTANT_SUCCESS_MESSAGES } from '@/constants/success-messages';
import { CompanyListItem, listCompanies } from '@/lib/companies';
import { ApiError } from '@/lib/http-client';
import { useRouteToast } from '@/lib/use-route-toast';

// `created` e `archived` chegam pela rota (cadastro e arquivamento);
// `unarchived` é definido nesta tela após reativar uma empresa.
const TOAST_MESSAGES = {
  created: CONSULTANT_SUCCESS_MESSAGES.companyCreated,
  archived: CONSULTANT_SUCCESS_MESSAGES.companyArchived,
  unarchived: CONSULTANT_SUCCESS_MESSAGES.companyUnarchived,
};

type Tab = 'active' | 'archived';

type ScreenState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'success'; active: CompanyListItem[]; archived: CompanyListItem[] };

export default function ConsultantHomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const toast = useRouteToast(TOAST_MESSAGES);
  const showToast = toast.show;

  const [state, setState] = useState<ScreenState>({ status: 'loading' });
  const [tab, setTab] = useState<Tab>('active');
  const [companyToUnarchive, setCompanyToUnarchive] = useState<string | null>(null);

  const fetchCompanies = useCallback(async () => {
    setState((prev) => (prev.status === 'success' ? prev : { status: 'loading' }));

    try {
      const [active, archived] = await Promise.all([listCompanies(), listCompanies(true)]);
      setState({ status: 'success', active, archived });
    } catch (error) {
      setState((prev) => {
        if (prev.status === 'success') return prev;
        const message =
          error instanceof ApiError
            ? error.message
            : 'Não foi possível carregar as empresas. Tente novamente.';
        return { status: 'error', message };
      });
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void fetchCompanies();
    }, [fetchCompanies]),
  );

  const handleUnarchived = useCallback(() => {
    setCompanyToUnarchive(null);
    showToast('unarchived');
    void fetchCompanies();
  }, [fetchCompanies, showToast]);

  const renderTab = (value: Tab, label: string) => {
    const isSelected = tab === value;

    return (
      <Pressable
        accessibilityRole="tab"
        accessibilityState={{ selected: isSelected }}
        onPress={() => setTab(value)}
        style={[styles.tab, isSelected ? styles.tabSelected : styles.tabIdle]}
      >
        <Text style={[styles.tabLabel, isSelected ? styles.tabLabelSelected : styles.tabLabelIdle]}>
          {label}
        </Text>
      </Pressable>
    );
  };

  const renderHeader = () => (
    <View>
      <View style={styles.tabs}>
        {renderTab('active', 'Empresas ativas')}
        {renderTab('archived', 'Empresas arquivadas')}
      </View>
      {tab === 'active' ? <CompanyAlertsPanel linkCompanies /> : null}
      <View style={styles.titleRow}>
        <Text style={styles.title}>{tab === 'active' ? 'EMPRESAS' : 'EMPRESAS ARQUIVADAS'}</Text>
        {tab === 'active' ? (
          <Button
            label="Nova empresa"
            onPress={() => router.push('/create-company')}
            icon={<MaterialCommunityIcons name="plus" size={18} color={colors.brandDeep} />}
          />
        ) : null}
      </View>
    </View>
  );

  const renderEmpty = () => (
    <View style={styles.emptyContainer}>
      <MaterialCommunityIcons name="office-building-outline" size={48} color={colors.textDarkMuted} />
      <Text style={styles.emptyText}>
        {tab === 'active' ? 'Nenhuma empresa cadastrada.' : 'Nenhuma empresa arquivada.'}
      </Text>
    </View>
  );

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      <AppHeader />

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
          data={tab === 'active' ? state.active : state.archived}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) =>
            tab === 'active' || !item.archivedAt ? (
              <CompanyCard
                name={item.name}
                address={item.address}
                onPress={() =>
                  router.push({
                    pathname: '/company-home',
                    params: { id: item.id, name: item.name, address: item.address ?? '' },
                  })
                }
              />
            ) : (
              <ArchivedCompanyCard
                name={item.name}
                address={item.address}
                archivedAt={item.archivedAt}
                onReactivate={() => setCompanyToUnarchive(item.id)}
              />
            )
          }
          ListHeaderComponent={renderHeader}
          ListEmptyComponent={renderEmpty}
          contentContainerStyle={[
            styles.listContent,
            { paddingBottom: Math.max(48, insets.bottom + 24) },
          ]}
          showsVerticalScrollIndicator={false}
        />
      )}

      <UnarchiveCompanyModal
        visible={companyToUnarchive !== null}
        companyId={companyToUnarchive ?? ''}
        onCancel={() => setCompanyToUnarchive(null)}
        onUnarchived={handleUnarchived}
      />

      <Toast message={toast.message} visible={toast.visible} onDismiss={toast.dismiss} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: colors.surface,
    flex: 1,
  },
  centeredContainer: {
    flex: 1,
  },
  tabs: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  tab: {
    alignItems: 'center',
    borderRadius: 8,
    flex: 1,
    justifyContent: 'center',
    minHeight: 40,
  },
  tabSelected: {
    backgroundColor: colors.brandDeep,
  },
  tabIdle: {
    backgroundColor: colors.tabInactive,
  },
  tabLabel: {
    fontSize: 13,
    fontWeight: '500',
  },
  tabLabelSelected: {
    color: colors.white,
  },
  tabLabelIdle: {
    color: colors.textDark,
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
    fontSize: 16,
    fontWeight: '500',
    letterSpacing: 0.2,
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