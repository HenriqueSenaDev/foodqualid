import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Linking from 'expo-linking';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppHeader } from '@/components/app-header';
import { Button } from '@/components/button';
import { CompanyBottomNav } from '@/components/company-bottom-nav';
import { DeleteMonthlyReportModal } from '@/components/delete-monthly-report-modal';
import { SecondaryHeader } from '@/components/secondary-header';
import { Toast } from '@/components/toast';
import { colors } from '@/constants/colors';
import { CONSULTANT_SUCCESS_MESSAGES } from '@/constants/success-messages';
import { ApiError } from '@/lib/http-client';
import {
  listMonthlyReports,
  MonthlyReportListItem,
  MonthlyReportStatus,
} from '@/lib/monthly-reports';
import { useRouteToast } from '@/lib/use-route-toast';

const TOAST_MESSAGES = {
  created: CONSULTANT_SUCCESS_MESSAGES.monthlyReportCreated,
  deleted: CONSULTANT_SUCCESS_MESSAGES.monthlyReportDeleted,
};

type ScreenState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | {
      status: 'success';
      companyName: string;
      reports: MonthlyReportListItem[];
    };

function formatFileSize(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function formatDate(dateString: string): string {
  try {
    const date = new Date(dateString);
    const day = date.toLocaleDateString('pt-BR', { day: '2-digit' });
    const month = date.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '');
    const year = date.toLocaleDateString('pt-BR', { year: 'numeric' });
    return `${day} ${month} ${year}`;
  } catch {
    return '';
  }
}

function StatusBadge({ status }: { status: MonthlyReportStatus }) {
  let label = 'Satisfatório';
  let badgeBg: string = colors.brandLime;
  let textColor: string = colors.brandDeep;

  if (status === 'WARNING') {
    label = 'Em alerta';
    badgeBg = '#FFC857';
    textColor = colors.brandDeep;
  } else if (status === 'POOR') {
    label = 'Ruim';
    badgeBg = '#FFD8D8';
    textColor = '#C0392B';
  }

  return (
    <View style={[styles.badge, { backgroundColor: badgeBg }]}>
      <Text style={[styles.badgeText, { color: textColor }]}>{label}</Text>
    </View>
  );
}

export default function MonthlyReportsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    id: companyId,
    companyName: companyNameParam,
    address: addressParam,
    companyAddress: companyAddressParam,
  } = useLocalSearchParams<{
    id: string;
    companyName?: string;
    address?: string;
    companyAddress?: string;
  }>();

  const resolvedAddress = companyAddressParam ?? addressParam;

  const toast = useRouteToast(TOAST_MESSAGES);
  const showToast = toast.show;

  const [state, setState] = useState<ScreenState>({ status: 'loading' });
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [reportToDelete, setReportToDelete] = useState<MonthlyReportListItem | null>(
    null,
  );

  const fetchReports = useCallback(async () => {
    if (!companyId) return;

    setState((prevState) =>
      prevState.status === 'success' ? prevState : { status: 'loading' },
    );

    try {
      const response = await listMonthlyReports(companyId);
      setState({
        status: 'success',
        companyName: response.companyName,
        reports: response.reports,
      });
    } catch (error) {
      setState((prevState) => {
        if (prevState.status === 'success') return prevState;
        const message =
          error instanceof ApiError
            ? error.message
            : 'Não foi possível carregar os relatórios. Tente novamente.';
        return { status: 'error', message };
      });
    }
  }, [companyId]);

  const handleRefresh = useCallback(async () => {
    if (!companyId) return;
    setIsRefreshing(true);
    try {
      const response = await listMonthlyReports(companyId);
      setState({
        status: 'success',
        companyName: response.companyName,
        reports: response.reports,
      });
    } catch {
      // keep existing state
    } finally {
      setIsRefreshing(false);
    }
  }, [companyId]);

  const handleBack = useCallback(() => {
    router.dismissTo('/consultant-home');
  }, [router]);

  // Chamado só depois que a API confirmou a exclusão.
  const handleReportDeleted = useCallback(
    (reportId: string) => {
      setReportToDelete(null);
      setState((prevState) =>
        prevState.status === 'success'
          ? {
              ...prevState,
              reports: prevState.reports.filter((report) => report.id !== reportId),
            }
          : prevState,
      );
      showToast('deleted');
      void fetchReports();
    },
    [fetchReports, showToast],
  );

  useFocusEffect(
    useCallback(() => {
      void fetchReports();

      const onBackPress = () => {
        handleBack();
        return true;
      };

      const subscription = BackHandler.addEventListener(
        'hardwareBackPress',
        onBackPress,
      );

      return () => {
        subscription.remove();
      };
    }, [fetchReports, handleBack]),
  );

  const currentCompanyName =
    (state.status === 'success' ? state.companyName : null) ??
    companyNameParam ??
    undefined;

  const handleOpenFile = (url: string) => {
    if (!url) return;
    void Linking.openURL(url);
  };

  const renderHeader = () => (
    <View style={styles.headerSection}>
      <View style={styles.titleRow}>
        <Text style={styles.title}>RELATÓRIOS</Text>
        <Button
          label="Novo relatório"
          variant="primary"
          onPress={() =>
            router.push(
              {
                pathname: `/companies/${companyId}/monthly-reports/create` as any,
                params: currentCompanyName
                  ? { companyName: currentCompanyName }
                  : {},
              } as any,
            )
          }
          icon={
            <MaterialCommunityIcons
              name="upload"
              size={18}
              color={colors.brandDeep}
            />
          }
        />
      </View>
    </View>
  );

  const renderEmpty = () => (
    <View style={styles.emptyContainer}>
      <MaterialCommunityIcons
        name="file-document-outline"
        size={48}
        color={colors.textDarkMuted}
      />
      <Text style={styles.emptyText}>Nenhum relatório enviado.</Text>
    </View>
  );

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      <AppHeader />
      <SecondaryHeader
        companyName={currentCompanyName}
        title="Relatórios"
        onBack={handleBack}
        showBackButton={false}
      />

      {state.status === 'loading' ? (
        <View style={styles.centeredContainer}>
          {renderHeader()}
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={colors.brandDeep} />
            <Text style={styles.loadingText}>Carregando relatórios...</Text>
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
              variant="outline-dark"
              onPress={fetchReports}
            />
          </View>
        </View>
      ) : (
        <FlatList
          data={state.reports}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={styles.cardContent}>
                <View style={styles.cardInfo}>
                  <Text style={styles.cardName}>{item.name}</Text>
                  <Text style={styles.cardSubtitle}>
                    Enviado em {formatDate(item.createdAt)} ·{' '}
                    {formatFileSize(item.file.size)}
                  </Text>
                </View>

                <View style={styles.cardActions}>
                  <StatusBadge status={item.status} />
                  <View style={styles.iconRow}>
                    {item.file.downloadUrl ? (
                      <Pressable
                        onPress={() => handleOpenFile(item.file.downloadUrl)}
                        hitSlop={8}
                        style={({ pressed }) => [
                          styles.actionButton,
                          pressed && styles.actionButtonPressed,
                        ]}
                        accessibilityRole="button"
                        accessibilityLabel="Visualizar arquivo do relatório"
                      >
                        <MaterialCommunityIcons
                          name="eye-outline"
                          size={20}
                          color={colors.brandDeep}
                        />
                      </Pressable>
                    ) : null}
                    <Pressable
                      onPress={() => setReportToDelete(item)}
                      hitSlop={8}
                      style={({ pressed }) => [
                        styles.actionButton,
                        pressed && styles.actionButtonPressed,
                      ]}
                      accessibilityRole="button"
                      accessibilityLabel={`Excluir relatório ${item.name}`}
                    >
                      <MaterialCommunityIcons
                        name="trash-can-outline"
                        size={20}
                        color={colors.danger}
                      />
                    </Pressable>
                  </View>
                </View>
              </View>
            </View>
          )}
          ListHeaderComponent={renderHeader}
          ListEmptyComponent={renderEmpty}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={handleRefresh}
              tintColor={colors.brandDeep}
              colors={[colors.brandDeep]}
            />
          }
          contentContainerStyle={[
            styles.listContent,
            { paddingBottom: Math.max(16, insets.bottom + 8) },
          ]}
          showsVerticalScrollIndicator={false}
        />
      )}

      {companyId ? (
        <CompanyBottomNav
          companyId={companyId}
          companyName={currentCompanyName}
          companyAddress={resolvedAddress}
          activeTab="reports"
        />
      ) : null}

      {companyId ? (
        <DeleteMonthlyReportModal
          companyId={companyId}
          report={reportToDelete}
          onCancel={() => setReportToDelete(null)}
          onDeleted={handleReportDeleted}
        />
      ) : null}

      <Toast
        message={toast.message}
        visible={toast.visible}
        onDismiss={toast.dismiss}
        aboveBottomNavigation
      />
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
  headerSection: {
    paddingBottom: 4,
  },
  titleRow: {
    alignItems: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 16,
  },
  title: {
    color: colors.brandDeep,
    fontSize: 16,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  listContent: {
    flexGrow: 1,
  },
  card: {
    backgroundColor: colors.white,
    borderColor: '#E8E8E8',
    borderRadius: 8,
    borderWidth: 1,
    elevation: 2,
    marginBottom: 12,
    marginHorizontal: 20,
    padding: 14,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
  },
  cardContent: {
    alignItems: 'stretch',
    flexDirection: 'row',
    gap: 12,
  },
  cardInfo: {
    flex: 1,
    gap: 4,
    justifyContent: 'center',
    minWidth: 0,
  },
  cardActions: {
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardName: {
    color: colors.textDark,
    flexShrink: 1,
    fontSize: 15,
    fontWeight: '600',
    lineHeight: 20,
    minWidth: 0,
  },
  cardSubtitle: {
    color: colors.textDarkMuted,
    fontSize: 11,
  },
  badge: {
    borderRadius: 7,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '600',
    lineHeight: 14,
    textAlign: 'center',
  },
  iconRow: {
    alignSelf: 'flex-end',
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    alignItems: 'center',
    borderRadius: 6,
    height: 28,
    justifyContent: 'center',
    width: 28,
  },
  actionButtonPressed: {
    opacity: 0.6,
  },
  loadingContainer: {
    alignItems: 'center',
    flex: 1,
    gap: 12,
    justifyContent: 'center',
    paddingBottom: 60,
  },
  loadingText: {
    color: colors.textDarkMuted,
    fontSize: 13,
  },
  errorContainer: {
    alignItems: 'center',
    flex: 1,
    gap: 12,
    justifyContent: 'center',
    paddingHorizontal: 30,
    paddingBottom: 60,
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