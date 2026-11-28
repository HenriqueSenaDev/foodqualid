import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Linking from 'expo-linking';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useMemo, useState } from 'react';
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
import { OwnerBottomNav } from '@/components/owner-bottom-nav';
import { DeleteMonthlyReportModal } from '@/components/delete-monthly-report-modal';
import { SecondaryHeader } from '@/components/secondary-header';
import { Toast } from '@/components/toast';
import { colors } from '@/constants/colors';
import { CONSULTANT_SUCCESS_MESSAGES } from '@/constants/success-messages';
import { ApiError } from '@/lib/http-client';
import {
  describeReportFile,
  getMonthlyReportFileAction,
  getMonthlyReportScreenMode,
  getMonthlyReportsErrorKind,
  getReportDownloadedMessage,
  MonthlyReportsErrorKind,
  REPORT_CREATED_MESSAGE,
  REPORT_FILE_UNAVAILABLE_LABEL,
} from '@/lib/monthly-report-view';
import {
  listMonthlyReports,
  MonthlyReportListItem,
  MonthlyReportStatus,
} from '@/lib/monthly-reports';

type ScreenState =
  | { status: 'loading' }
  | { status: 'error'; kind: MonthlyReportsErrorKind; message: string }
  | {
      status: 'success';
      companyName: string;
      reports: MonthlyReportListItem[];
    };

type Feedback = { message: string; tone: 'success' | 'error'; key: number };

const OPEN_FILE_ERROR = 'Não foi possível baixar o arquivo do relatório. Tente novamente.';
const REFRESH_ERROR = 'Não foi possível atualizar os relatórios. Tente novamente.';

const STATUS_BADGES: Record<
  MonthlyReportStatus,
  { label: string; backgroundColor: string; textColor: string }
> = {
  SATISFACTORY: {
    label: 'Satisfatório',
    backgroundColor: colors.brandLime,
    textColor: colors.brandDeep,
  },
  WARNING: {
    label: 'Em alerta',
    backgroundColor: colors.answerNotApplicable,
    textColor: colors.brandDeep,
  },
  POOR: {
    label: 'Ruim',
    backgroundColor: '#FFD8D8',
    textColor: '#C0392B',
  },
};

function StatusBadge({ status }: { status: MonthlyReportStatus }) {
  const badge = STATUS_BADGES[status] ?? STATUS_BADGES.SATISFACTORY;

  return (
    <View style={[styles.badge, { backgroundColor: badge.backgroundColor }]}>
      <Text style={[styles.badgeText, { color: badge.textColor }]}>{badge.label}</Text>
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
    created,
    role,
    userRole,
  } = useLocalSearchParams<{
    id: string;
    companyName?: string;
    address?: string;
    companyAddress?: string;
    created?: string;
    role?: 'CONSULTANT' | 'OWNER' | 'EMPLOYEE';
    userRole?: 'CONSULTANT' | 'OWNER' | 'EMPLOYEE';
  }>();

  const mode = useMemo(() => getMonthlyReportScreenMode(role ?? userRole), [role, userRole]);
  const isOwner = mode.role === 'OWNER';
  const resolvedAddress = companyAddressParam ?? addressParam;

  const [dismissedCreated, setDismissedCreated] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  const showFeedback = useCallback((message: string, tone: Feedback['tone']) => {
    setFeedback({ message, tone, key: Date.now() });
  }, []);

  const isCreatedBannerVisible =
    mode.canCreate && Boolean(created) && created !== dismissedCreated;
  const banner: Feedback | null =
    feedback ??
    (isCreatedBannerVisible
      ? { message: REPORT_CREATED_MESSAGE, tone: 'success', key: 0 }
      : null);

  const handleDismissBanner = useCallback(() => {
    if (feedback) {
      setFeedback(null);
      return;
    }
    setDismissedCreated(created ?? null);
  }, [created, feedback]);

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
        const apiError = error instanceof ApiError ? error : null;
        return {
          status: 'error',
          kind: getMonthlyReportsErrorKind(apiError?.status),
          message:
            apiError?.message ??
            'Não foi possível carregar os relatórios. Tente novamente.',
        };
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
      showFeedback(REFRESH_ERROR, 'error');
    } finally {
      setIsRefreshing(false);
    }
  }, [companyId, showFeedback]);

  const handleBack = useCallback(() => {
    if (isOwner) {
      router.dismissTo({
        pathname: '/home',
        params: {
          role: 'OWNER',
          ...(companyId ? { id: companyId } : {}),
          ...(companyNameParam ? { companyName: companyNameParam } : {}),
        },
      });
      return;
    }
    router.dismissTo('/consultant-home');
  }, [router, isOwner, companyId, companyNameParam]);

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
      showFeedback(CONSULTANT_SUCCESS_MESSAGES.monthlyReportDeleted, 'success');
      void fetchReports();
    },
    [fetchReports, showFeedback],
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

  const handleDownload = useCallback(
    async (report: MonthlyReportListItem, url: string) => {
      try {
        await Linking.openURL(url);
        showFeedback(getReportDownloadedMessage(report.name), 'success');
      } catch {
        showFeedback(OPEN_FILE_ERROR, 'error');
      }
    },
    [showFeedback],
  );

  const renderSectionHeader = () => (
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionTitle}>RELATÓRIOS</Text>
      {mode.canCreate ? (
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
              name="tray-arrow-up"
              size={18}
              color={colors.brandDeep}
            />
          }
          style={styles.createButton}
        />
      ) : null}
    </View>
  );

  const renderEmpty = () => (
    <View style={styles.emptyContainer}>
      <MaterialCommunityIcons
        name="file-document-outline"
        size={48}
        color={colors.textDarkMuted}
      />
      <Text style={styles.emptyText}>{mode.emptyMessage}</Text>
    </View>
  );

  const renderReport = ({ item }: { item: MonthlyReportListItem }) => {
    const fileAction = getMonthlyReportFileAction(item);

    return (
      <View style={styles.card}>
        <View style={styles.cardInfo}>
          <Text style={styles.cardName}>{item.name}</Text>
          <Text style={styles.cardSubtitle}>{describeReportFile(item)}</Text>
          {fileAction.type === 'unavailable' ? (
            <Text style={styles.cardUnavailable}>{REPORT_FILE_UNAVAILABLE_LABEL}</Text>
          ) : null}
        </View>

        <View style={styles.cardSide}>
          <StatusBadge status={item.status} />
          <View style={styles.cardActions}>
            {fileAction.type === 'open' ? (
              <Pressable
                onPress={() => void handleDownload(item, fileAction.url)}
                hitSlop={10}
                style={({ pressed }) => [
                  styles.actionButton,
                  pressed && styles.actionButtonPressed,
                ]}
                accessibilityRole="button"
                accessibilityLabel={`Baixar arquivo do relatório ${item.name}`}
              >
                <MaterialCommunityIcons
                  name="tray-arrow-down"
                  size={20}
                  color={colors.brandDeep}
                />
              </Pressable>
            ) : (
              <View
                style={styles.actionButton}
                accessible
                accessibilityLabel={fileAction.message}
              >
                <MaterialCommunityIcons
                  name="download-off-outline"
                  size={20}
                  color={colors.textDarkMuted}
                />
              </View>
            )}
            {mode.canDelete ? (
              <Pressable
                onPress={() => setReportToDelete(item)}
                hitSlop={10}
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
            ) : null}
          </View>
        </View>
      </View>
    );
  };

  const renderError = (error: Extract<ScreenState, { status: 'error' }>) => {
    const isAccessDenied = error.kind === 'access-denied';

    return (
      <View style={styles.errorContainer}>
        <MaterialCommunityIcons
          name={isAccessDenied ? 'lock-outline' : 'alert-circle-outline'}
          size={48}
          color={colors.danger}
        />
        <Text accessibilityRole="alert" style={styles.errorText}>
          {error.message}
        </Text>
        {isAccessDenied ? (
          <Button label="Voltar" variant="outline-dark" onPress={handleBack} />
        ) : (
          <Button
            label="Tentar novamente"
            variant="outline-dark"
            onPress={fetchReports}
          />
        )}
      </View>
    );
  };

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

      {banner ? (
        <View style={styles.bannerArea}>
          <Toast
            key={banner.key}
            inline
            message={banner.message}
            visible
            onDismiss={handleDismissBanner}
            icon={banner.tone === 'success' ? 'check-circle-outline' : 'alert-circle-outline'}
          />
        </View>
      ) : null}

      {state.status === 'loading' ? (
        <View style={styles.stateContainer}>
          {renderSectionHeader()}
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={colors.brandDeep} />
            <Text style={styles.loadingText}>Carregando relatórios...</Text>
          </View>
        </View>
      ) : state.status === 'error' ? (
        <View style={styles.stateContainer}>
          {renderSectionHeader()}
          {renderError(state)}
        </View>
      ) : (
        <FlatList
          data={state.reports}
          keyExtractor={(item) => item.id}
          renderItem={renderReport}
          ListHeaderComponent={renderSectionHeader}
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
        isOwner ? (
          <OwnerBottomNav
            activeTab="reports"
            companyId={companyId}
            companyName={currentCompanyName}
          />
        ) : (
          <CompanyBottomNav
            companyId={companyId}
            companyName={currentCompanyName}
            companyAddress={resolvedAddress}
            activeTab="reports"
          />
        )
      ) : null}

      {companyId && mode.canDelete ? (
        <DeleteMonthlyReportModal
          companyId={companyId}
          report={reportToDelete}
          onCancel={() => setReportToDelete(null)}
          onDeleted={handleReportDeleted}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: colors.surface,
    flex: 1,
  },
  bannerArea: {
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  stateContainer: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  listContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  sectionHeader: {
    alignItems: 'flex-start',
  },
  sectionTitle: {
    color: colors.brandDeep,
    fontSize: 15,
    fontWeight: '600',
    letterSpacing: 0.2,
    marginBottom: 12,
  },
  createButton: {
    marginBottom: 16,
  },
  card: {
    alignItems: 'stretch',
    backgroundColor: colors.white,
    borderColor: '#E8E8E8',
    borderRadius: 8,
    borderWidth: 1,
    elevation: 2,
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
    minHeight: 68,
    paddingHorizontal: 20,
    paddingVertical: 12,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
  },
  cardInfo: {
    flex: 1,
    gap: 4,
    justifyContent: 'center',
    minWidth: 0,
  },
  cardName: {
    color: colors.textDark,
    flexShrink: 1,
    fontSize: 13,
    fontWeight: '500',
    lineHeight: 18,
  },
  cardSubtitle: {
    color: colors.textDark,
    fontSize: 11,
  },
  cardUnavailable: {
    color: colors.danger,
    fontSize: 11,
    fontWeight: '500',
  },
  cardSide: {
    alignItems: 'flex-end',
    gap: 8,
    justifyContent: 'space-between',
  },
  cardActions: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  badge: {
    alignItems: 'center',
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '500',
    lineHeight: 14,
  },
  actionButton: {
    alignItems: 'center',
    borderRadius: 6,
    height: 24,
    justifyContent: 'center',
    width: 24,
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
    paddingHorizontal: 10,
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
    paddingHorizontal: 10,
    paddingTop: 48,
  },
  emptyText: {
    color: colors.textDarkMuted,
    fontSize: 13,
    textAlign: 'center',
  },
});