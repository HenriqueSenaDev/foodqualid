import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppHeader } from '@/components/app-header';
import { Button } from '@/components/button';
import { DashboardAlertCard } from '@/components/dashboard/dashboard-alert-card';
import { OwnerBottomNav } from '@/components/owner-bottom-nav';
import { colors } from '@/constants/colors';
import { getOwnerDashboard } from '@/lib/dashboard';
import {
  DashboardAlert,
  describeCompanySubtitle,
  describeDashboardAlert,
  OwnerDashboard,
} from '@/lib/dashboard-alerts';
import { listEmployees } from '@/lib/employees';
import { ApiError } from '@/lib/http-client';

type State =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; dashboard: OwnerDashboard };

type OwnerDashboardScreenProps = {
  companyId?: string;
  companyName?: string;
};

function alertKey(alert: DashboardAlert): string {
  switch (alert.type) {
    case 'OVERDUE_TRAINING':
      return `${alert.type}:${alert.trainingId}`;
    case 'MONTHLY_REPORT_AVAILABLE':
      return `${alert.type}:${alert.reportId}`;
    default:
      return alert.type;
  }
}

/**
 * Tela inicial do Proprietário (Figma: Tela|Gestor|Dashboard): empresa,
 * última visita e alertas, com acesso às áreas que o Proprietário consulta.
 */
export function OwnerDashboardScreen({ companyId, companyName }: OwnerDashboardScreenProps) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [state, setState] = useState<State>({ status: 'loading' });
  const [refreshing, setRefreshing] = useState(false);
  const [openError, setOpenError] = useState<string | null>(null);
  const requestId = useRef(0);

  const load = useCallback(async () => {
    const id = ++requestId.current;
    setOpenError(null);
    try {
      const resolvedCompanyId = companyId || (await listEmployees()).company.id;
      const dashboard = await getOwnerDashboard(resolvedCompanyId);
      if (id === requestId.current) setState({ status: 'ready', dashboard });
    } catch (error) {
      if (id === requestId.current) {
        setState({
          status: 'error',
          message: error instanceof ApiError
            ? error.message
            : 'Não foi possível carregar os alertas da empresa. Tente novamente.',
        });
      }
    }
  }, [companyId]);

  useFocusEffect(useCallback(() => {
    void load();
    return () => { requestId.current += 1; };
  }, [load]));

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await load();
    } finally {
      setRefreshing(false);
    }
  }, [load]);

  const retry = () => {
    setState({ status: 'loading' });
    void load();
  };

  const company = state.status === 'ready' ? state.dashboard.company : null;
  const resolvedCompanyId = company?.id ?? companyId;
  const resolvedCompanyName = company?.name ?? companyName;

  const alertAction = (alert: DashboardAlert): (() => void) | undefined => {
    if (alert.type === 'OVERDUE_TRAINING' && resolvedCompanyId) {
      return () => router.push({
        pathname: `/companies/${resolvedCompanyId}/trainings/${alert.trainingId}` as any,
        params: { role: 'OWNER', ...(resolvedCompanyName ? { companyName: resolvedCompanyName } : {}) },
      } as any);
    }
    if (alert.type === 'MONTHLY_REPORT_AVAILABLE' && alert.downloadUrl) {
      return () => {
        setOpenError(null);
        Linking.openURL(alert.downloadUrl).catch(() => {
          setOpenError('Não foi possível abrir o relatório. Tente novamente.');
        });
      };
    }
    // Estoque não tem área de consulta para o Proprietário: o alerta só informa.
    return undefined;
  };

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      <AppHeader />
      <View style={styles.companyHeader}>
        <Text style={styles.companyName} numberOfLines={2}>
          {resolvedCompanyName ?? 'Minha empresa'}
        </Text>
        {company ? (
          <Text style={styles.companySubtitle} numberOfLines={2}>
            {describeCompanySubtitle(company)}
          </Text>
        ) : null}
      </View>

      {state.status === 'loading' ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.brandDeep} />
          <Text style={styles.mutedText}>Carregando alertas...</Text>
        </View>
      ) : state.status === 'error' ? (
        <View style={styles.centered}>
          <MaterialCommunityIcons name="alert-circle-outline" size={42} color={colors.danger} />
          <Text accessibilityRole="alert" style={styles.errorText}>{state.message}</Text>
          <Button label="Tentar novamente" variant="outline-dark" onPress={retry} />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={[styles.content, { paddingBottom: Math.max(20, insets.bottom + 12) }]}
          refreshControl={(
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void handleRefresh()}
              tintColor={colors.brandDeep}
              colors={[colors.brandDeep]}
            />
          )}
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.sectionTitle}>ALERTAS</Text>
          {state.dashboard.alerts.length === 0 ? (
            <View style={styles.emptyCard}>
              <MaterialCommunityIcons name="check-circle-outline" size={32} color={colors.brandDeep} />
              <Text style={styles.emptyTitle}>Nenhum alerta no momento</Text>
              <Text style={styles.mutedText}>Estoque, treinamentos e relatórios estão em dia.</Text>
            </View>
          ) : state.dashboard.alerts.map((alert) => {
            const { title, subtitle } = describeDashboardAlert(alert);
            return (
              <DashboardAlertCard
                key={alertKey(alert)}
                title={title}
                subtitle={subtitle}
                severity={alert.severity}
                onPress={alertAction(alert)}
              />
            );
          })}
          {openError ? <Text accessibilityRole="alert" style={styles.errorText}>{openError}</Text> : null}
        </ScrollView>
      )}

      <OwnerBottomNav activeTab="home" companyId={resolvedCompanyId} companyName={resolvedCompanyName} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: colors.surface, flex: 1 },
  // Figma "Gestor|Header": verde principal com 20% de preto por cima.
  companyHeader: { backgroundColor: '#0E2F2A', gap: 3, paddingHorizontal: 20, paddingVertical: 24 },
  companyName: { color: colors.white, fontSize: 20, fontWeight: '600' },
  companySubtitle: { color: colors.surface, fontSize: 10 },
  content: { gap: 7, padding: 20 },
  sectionTitle: { color: colors.textDark, fontSize: 11, fontWeight: '500', marginBottom: 4 },
  centered: { alignItems: 'center', flex: 1, gap: 12, justifyContent: 'center', paddingHorizontal: 28 },
  emptyCard: {
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: 7,
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 24,
  },
  emptyTitle: { color: colors.textDark, fontSize: 14, fontWeight: '600' },
  mutedText: { color: colors.textDarkMuted, fontSize: 12, textAlign: 'center' },
  errorText: { color: colors.danger, fontSize: 13, lineHeight: 18, textAlign: 'center' },
});
