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
import { SecondaryHeader } from '@/components/secondary-header';
import { Toast } from '@/components/toast';
import { colors } from '@/constants/colors';
import { ApiError } from '@/lib/http-client';
import {
  describeReportFile,
  getMonthlyReportFileAction,
  getMonthlyReportScreenMode,
  getMonthlyReportsErrorKind,
  MonthlyReportsErrorKind,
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

type Feedback = { message: string; key: number };

const CREATED_MESSAGE = 'Novo relatório enviado com sucesso!';
const OPEN_FILE_ERROR = 'Não foi possível abrir o arquivo do relatório. Tente novamente.';
const REFRESH_ERROR = 'Não foi possível atualizar os relatórios. Tente novamente.';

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
  const isCreatedToastVisible = mode.canCreate && Boolean(created) && created !== dismissedCreated;
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  const showFeedback = useCallback((message: string) => {
    setFeedback({ message, key: Date.now() });
  }, []);

  const handleDismissToast = useCallback(() => {
    if (feedback) {
      setFeedback(null);
      return;
    }
    setDismissedCreated(created ?? null);
  }, [created, feedback]);

  const [state, setState] = useState<ScreenState>({ status: 'loading' });
  const [isRefreshing, setIsRefreshing] = useState(false);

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
      showFeedback(REFRESH_ERROR);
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

  const handleOpenFile = useCallback(
    async (url: string) => {
      try {
        await Linking.openURL(url);
      } catch {
        showFeedback(OPEN_FILE_ERROR);
      }
    },
    [showFeedback],
  );

  const renderHeader = () => (
    <View style={styles.headerSection}>
      <View style={styles.titleRow}>
        <Text style={styles.title}>RELATÓRIOS</Text>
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
                name="upload"
                size={18}
                color={colors.brandDeep}
              />
            }
          />
        ) : null}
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
      <Text style={styles.emptyText}>{mode.emptyMessage}</Text>
    </View>
  );

  const renderReport = ({ item }: { item: MonthlyReportListItem }) => {
    const fileAction = getMonthlyReportFileAction(item);

    return (
      <View style={styles.card}>
        <View style={styles.cardContent}>
          <View style={styles.cardInfo}>
            <Text style={styles.cardName}>{item.name}</Text>
            <Text style={styles.cardSubtitle}>{describeReportFile(item)}</Text>
            {fileAction.type === 'unavailable' ? (
              <Text style={styles.cardUnavailable}>{REPORT_FILE_UNAVAILABLE_LABEL}</Text>
            ) : null}
          </View>

          <View style={styles.cardActions}>
            <StatusBadge status={item.status} />
            {fileAction.type === 'open' ? (
              <Pressable
                onPress={() => void handleOpenFile(fileAction.url)}
                hitSlop={8}
                style={({ pressed }) => [
                  styles.actionButton,
                  pressed && styles.actionButtonPressed,
                ]}
                accessibilityRole="button"
                accessibilityLabel={`Visualizar arquivo do relatório ${item.name}`}
              >
                <MaterialCommunityIcons
                  name="eye-outline"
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
                  name="eye-off-outline"
                  size={20}
                  color={colors.textDarkMuted}
                />
              </View>
            )}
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
          {renderError(state)}
        </View>
      ) : (
        <FlatList
          data={state.reports}
          keyExtractor={(item) => item.id}
          renderItem={renderReport}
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

      <Toast
        key={feedback?.key ?? 'created'}
        message={feedback?.message ?? CREATED_MESSAGE}
        visible={Boolean(feedback) || isCreatedToastVisible}
        onDismiss={handleDismissToast}
        icon={feedback ? 'alert-circle-outline' : undefined}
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
  cardUnavailable: {
    color: colors.danger,
    fontSize: 11,
    fontWeight: '500',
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
  actionButton: {
    alignSelf: 'flex-end',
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