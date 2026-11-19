import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useRef, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppHeader } from '@/components/app-header';
import { Button } from '@/components/button';
import { CompanyBottomNav } from '@/components/company-bottom-nav';
import {
  DeleteEmployeeDialog,
  EditEmployeeDialog,
} from '@/components/employee-dialogs';
import { SecondaryHeader } from '@/components/secondary-header';
import { Spinner } from '@/components/spinner';
import { Toast } from '@/components/toast';
import { colors } from '@/constants/colors';
import { Employee, EmployeeList, listEmployees } from '@/lib/employees';

type State =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'success'; data: EmployeeList };
type Dialog = { kind: 'edit' | 'delete'; employee: Employee } | null;

export default function EmployeesScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    companyId,
    companyName: companyNameParam,
    address: addressParam,
  } = useLocalSearchParams<{
    companyId?: string;
    companyName?: string;
    address?: string;
  }>();
  const [state, setState] = useState<State>({ status: 'loading' });
  const [dialog, setDialog] = useState<Dialog>(null);
  const [toast, setToast] = useState('');
  const requestVersion = useRef(0);
  const dismissToast = useCallback(() => setToast(''), []);
  const fetchEmployees = useCallback(async () => {
    const version = ++requestVersion.current;
    setState({ status: 'loading' });
    try {
      const data = await listEmployees(companyId);
      if (version === requestVersion.current)
        setState({ status: 'success', data });
    } catch (error) {
      if (version === requestVersion.current)
        setState({
          status: 'error',
          message:
            error instanceof Error
              ? error.message
              : 'Não foi possível carregar a equipe.',
        });
    }
  }, [companyId]);
  useFocusEffect(
    useCallback(() => {
      setDialog(null);
      void fetchEmployees();
      return () => {
        requestVersion.current++;
      };
    }, [fetchEmployees]),
  );

  function saved(employee: Employee) {
    setState((previous) =>
      previous.status !== 'success'
        ? previous
        : {
            ...previous,
            data: {
              ...previous.data,
              employees: previous.data.employees
                .map((item) => (item.id === employee.id ? employee : item))
                .sort((a, b) => a.name.localeCompare(b.name)),
            },
          },
    );
    setDialog(null);
    setToast('Funcionário atualizado com sucesso');
  }
  function deleted(id: string) {
    setState((previous) =>
      previous.status !== 'success'
        ? previous
        : {
            ...previous,
            data: {
              ...previous.data,
              employees: previous.data.employees.filter(
                (item) => item.id !== id,
              ),
            },
          },
    );
    setDialog(null);
    setToast('Funcionário excluído. Acesso revogado.');
  }
  const currentCompanyName =
    companyNameParam ??
    (state.status === 'success' ? state.data.company.name : undefined);
  const canManage = state.status === 'success' && state.data.canManage;
  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      <AppHeader />
      <SecondaryHeader
        companyName={currentCompanyName}
        title="Funcionários"
        onBack={() => router.back()}
      />
      <View style={styles.heading}>
        <Text style={styles.title}>LISTA DE FUNCIONÁRIOS</Text>
        {canManage ? (
          <Button
            label="Novo funcionário"
            onPress={() =>
              router.push({
                pathname: '/create-employee',
                params: {
                  companyId:
                    state.status === 'success'
                      ? state.data.company.id
                      : undefined,
                  companyName:
                    state.status === 'success'
                      ? state.data.company.name
                      : undefined,
                },
              })
            }
            icon={
              <MaterialCommunityIcons
                name="plus"
                size={16}
                color={colors.brandDeep}
              />
            }
          />
        ) : null}
      </View>
      {state.status === 'loading' ? (
        <View style={styles.center}>
          <Spinner size="large" />
        </View>
      ) : state.status === 'error' ? (
        <View style={styles.center}>
          <Text accessibilityRole="alert" style={styles.error}>
            {state.message}
          </Text>
          <Button label="Tentar novamente" onPress={fetchEmployees} />
        </View>
      ) : (
        <FlatList
          data={state.data.employees}
          keyExtractor={(item) => item.id}
          onRefresh={fetchEmployees}
          refreshing={false}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <Text style={styles.empty}>
              Nenhum funcionário cadastrado nesta empresa.
            </Text>
          }
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={styles.avatar}>
                <Text style={styles.initials}>{initials(item.name)}</Text>
              </View>
              <View style={styles.details}>
                <Text style={styles.name}>{item.name}</Text>
                <Text style={styles.jobTitle}>
                  {item.jobTitle || 'Função não informada'}
                </Text>
              </View>
              {canManage ? (
                <View style={styles.actions}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Editar ${item.name}`}
                    style={styles.iconButton}
                    onPress={() => setDialog({ kind: 'edit', employee: item })}
                  >
                    <MaterialCommunityIcons
                      name="pencil-outline"
                      size={20}
                      color={colors.brandDeep}
                    />
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Excluir ${item.name}`}
                    style={styles.iconButton}
                    onPress={() =>
                      setDialog({ kind: 'delete', employee: item })
                    }
                  >
                    <MaterialCommunityIcons
                      name="trash-can-outline"
                      size={20}
                      color={colors.danger}
                    />
                  </Pressable>
                </View>
              ) : null}
            </View>
          )}
        />
      )}
      {companyId ? (
        <CompanyBottomNav
          companyId={companyId}
          companyName={currentCompanyName}
          companyAddress={addressParam}
          activeTab={null}
        />
      ) : (
        <View
          style={[
            styles.navigation,
            { paddingBottom: Math.max(insets.bottom, 10) },
          ]}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Voltar ao início"
            style={styles.navItem}
            onPress={() =>
              router.canGoBack()
                ? router.back()
                : router.replace({ pathname: '/home', params: { role: 'OWNER' } })
            }
          >
            <MaterialCommunityIcons
              name="home-outline"
              size={24}
              color={colors.brandDeep}
            />
            <Text style={styles.navLabel}>Início</Text>
          </Pressable>
          <View
            accessibilityRole="tab"
            accessibilityState={{ selected: true }}
            style={styles.navItem}
          >
            <View style={styles.selectedTab}>
              <MaterialCommunityIcons
                name="account-group-outline"
                size={24}
                color={colors.brandDeep}
              />
            </View>
            <Text style={styles.navLabel}>Equipe</Text>
          </View>
        </View>
      )}
      {dialog?.kind === 'edit' ? (
        <EditEmployeeDialog
          key={dialog.employee.id}
          employee={dialog.employee}
          onCancel={() => setDialog(null)}
          onSaved={saved}
        />
      ) : null}
      {dialog?.kind === 'delete' ? (
        <DeleteEmployeeDialog
          key={dialog.employee.id}
          employee={dialog.employee}
          onCancel={() => setDialog(null)}
          onDeleted={deleted}
        />
      ) : null}
      <Toast
        message={toast}
        visible={Boolean(toast)}
        onDismiss={dismissToast}
        aboveBottomNavigation
      />
    </View>
  );
}

function initials(name: string) {
  const words = name.trim().split(/\s+/);
  return (
    (words[0]?.[0] ?? '').toUpperCase() +
    (words.length > 1 ? words[words.length - 1][0].toUpperCase() : '')
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.surface },
  header: {
    backgroundColor: colors.brandDeep,
    paddingHorizontal: 20,
    paddingBottom: 24,
  },
  company: { color: colors.white, fontSize: 20, fontWeight: '600' },
  heading: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
  },
  title: { color: colors.textDark, fontSize: 13, fontWeight: '500' },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    padding: 24,
  },
  list: { paddingHorizontal: 20, paddingBottom: 24, flexGrow: 1 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.white,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 7,
    marginBottom: 10,
    boxShadow: '0px 4px 4px rgba(0,0,0,0.1)',
  },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.brandDeep,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: { color: colors.white, fontSize: 14, fontWeight: '600' },
  details: { flex: 1, gap: 3 },
  name: { color: colors.brandDeep, fontSize: 13, fontWeight: '500' },
  jobTitle: { color: colors.brandDeep, fontSize: 11 },
  actions: { flexDirection: 'row' },
  iconButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  error: { color: colors.danger, textAlign: 'center' },
  empty: { color: colors.textDarkMuted, textAlign: 'center', paddingTop: 50 },
  navigation: {
    backgroundColor: colors.white,
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingTop: 8,
  },
  navItem: {
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 64,
    minHeight: 48,
  },
  selectedTab: {
    borderRadius: 20,
    backgroundColor: colors.brandLime,
    padding: 6,
  },
  navLabel: { color: colors.brandDeep, fontSize: 11 },
});
