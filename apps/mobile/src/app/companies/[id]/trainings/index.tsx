import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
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
import { CompanyBottomNav } from '@/components/company-bottom-nav';
import { EmployeeBottomNav } from '@/components/employee-bottom-nav';
import { SecondaryHeader } from '@/components/secondary-header';
import { Toast } from '@/components/toast';
import { TrainingReaderList } from '@/components/training-reader-list';
import { colors } from '@/constants/colors';
import { ApiError } from '@/lib/http-client';
import { formatParticipants, formatShortTrainingDate } from '@/lib/training-form';
import { listTrainings, TrainingDisplayStatus, TrainingListItem } from '@/lib/trainings';

type ScreenState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | {
      status: 'success';
      companyName: string;
      trainings: TrainingListItem[];
    };

const STATUS_BADGES: Record<TrainingDisplayStatus, { label: string; backgroundColor: string }> = {
  SCHEDULED: { label: 'Agendado', backgroundColor: colors.answerNotApplicable },
  OVERDUE: { label: 'Atrasado', backgroundColor: colors.danger },
  COMPLETED: { label: 'Finalizado', backgroundColor: colors.brandLime },
};

const TOAST_MESSAGES: Record<string, string> = {
  created: 'Treinamento agendado com sucesso!',
  updated: 'Treinamento salvo com sucesso!',
  deleted: 'Treinamento excluído com sucesso!',
};

function StatusBadge({ status }: { status: TrainingDisplayStatus }) {
  const badge = STATUS_BADGES[status];

  return (
    <View style={[styles.badge, { backgroundColor: badge.backgroundColor }]}>
      <Text style={styles.badgeText}>{badge.label}</Text>
    </View>
  );
}

export default function TrainingsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    id: companyId,
    companyName: companyNameParam,
    address: addressParam,
    companyAddress: companyAddressParam,
    role,
    userRole: userRoleParam,
    feedback,
    feedbackAt,
  } = useLocalSearchParams<{
    id: string;
    companyName?: string;
    address?: string;
    companyAddress?: string;
    role?: 'CONSULTANT' | 'OWNER' | 'EMPLOYEE';
    userRole?: 'CONSULTANT' | 'OWNER' | 'EMPLOYEE';
    feedback?: string;
    feedbackAt?: string;
  }>();

  const effectiveRole = role ?? userRoleParam;
  const isEmployee = effectiveRole === 'EMPLOYEE';
  const isOwner = effectiveRole === 'OWNER';
  const companyAddress = companyAddressParam ?? addressParam;

  const [state, setState] = useState<ScreenState>({ status: 'loading' });
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [dismissedFeedback, setDismissedFeedback] = useState<string | null>(null);
  const toastMessage = feedback ? TOAST_MESSAGES[feedback] : undefined;
  const isToastVisible = Boolean(toastMessage && feedbackAt) && feedbackAt !== dismissedFeedback;
  const handleDismissToast = useCallback(
    () => setDismissedFeedback(feedbackAt ?? null),
    [feedbackAt],
  );

  const fetchTrainings = useCallback(async () => {
    if (isEmployee || isOwner || !companyId) return;

    setState((current) => (current.status === 'success' ? current : { status: 'loading' }));

    try {
      const response = await listTrainings(companyId);
      setState({
        status: 'success',
        companyName: response.companyName,
        trainings: response.trainings,
      });
    } catch (error) {
      setState((current) => {
        if (current.status === 'success') return current;
        return {
          status: 'error',
          message:
            error instanceof ApiError
              ? error.message
              : 'Não foi possível carregar os treinamentos. Tente novamente.',
        };
      });
    }
  }, [companyId, isEmployee, isOwner]);

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      await fetchTrainings();
    } finally {
      setIsRefreshing(false);
    }
  }, [fetchTrainings]);

  const handleBack = useCallback(() => {
    router.replace(isEmployee
      ? { pathname: '/home', params: { role: 'EMPLOYEE', id: companyId, ...(companyNameParam ? { companyName: companyNameParam } : {}) } }
      : '/consultant-home');
  }, [router, isEmployee, companyId, companyNameParam]);

  useFocusEffect(
    useCallback(() => {
      void fetchTrainings();

      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        handleBack();
        return true;
      });

      return () => subscription.remove();
    }, [fetchTrainings, handleBack]),
  );

  const currentCompanyName =
    (state.status === 'success' ? state.companyName : null) ?? companyNameParam ?? undefined;
  const companyParams = {
    ...(currentCompanyName ? { companyName: currentCompanyName } : {}),
    ...(companyAddress ? { companyAddress } : {}),
  };

  const { pending, history } = useMemo(() => {
    const trainings = state.status === 'success' ? state.trainings : [];
    return {
      pending: trainings.filter((training) => training.displayStatus !== 'COMPLETED'),
      history: trainings
        .filter((training) => training.displayStatus === 'COMPLETED')
        .reverse(),
    };
  }, [state]);

  const openTraining = (trainingId: string) => {
    router.push({
      pathname: `/companies/${companyId}/trainings/${trainingId}` as any,
      params: companyParams,
    } as any);
  };

  const renderCard = (training: TrainingListItem) => (
    <Pressable
      key={training.id}
      accessibilityRole="button"
      accessibilityLabel={`${training.title}, ${STATUS_BADGES[training.displayStatus].label}`}
      onPress={() => openTraining(training.id)}
      style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
    >
      <View style={styles.cardInfo}>
        <Text style={styles.cardTitle}>
          {training.title}
        </Text>
        <Text style={styles.cardSubtitle}>
          {formatShortTrainingDate(training.scheduledDate)} ·{' '}
          {formatParticipants(training.participantsCount)}
        </Text>
      </View>
      <StatusBadge status={training.displayStatus} />
    </Pressable>
  );

  if (isEmployee || isOwner) {
    return (
      <TrainingReaderList
        companyId={companyId}
        companyName={companyNameParam}
        userRole={isEmployee ? 'EMPLOYEE' : 'OWNER'}
      />
    );
  }

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      <AppHeader />
      <SecondaryHeader companyName={currentCompanyName} title="Treinamentos" onBack={handleBack} showBackButton={false} />

      {state.status === 'loading' ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.brandDeep} />
          <Text style={styles.mutedText}>Carregando treinamentos...</Text>
        </View>
      ) : state.status === 'error' ? (
        <View style={styles.centered}>
          <MaterialCommunityIcons name="alert-circle-outline" size={48} color={colors.danger} />
          <Text style={styles.errorText}>{state.message}</Text>
          <Button label="Tentar novamente" variant="outline-dark" onPress={fetchTrainings} />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={[
            styles.content,
            { paddingBottom: Math.max(24, insets.bottom + 16) },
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
          <Text style={styles.sectionTitle}>TREINAMENTOS PENDENTES</Text>
          <Button
            label="Agendar treinamento"
            variant="primary"
            onPress={() =>
              router.push({
                pathname: `/companies/${companyId}/trainings/new` as any,
                params: companyParams,
              } as any)
            }
            icon={
              <MaterialCommunityIcons
                name="calendar-plus-outline"
                size={18}
                color={colors.brandDeep}
              />
            }
            style={styles.scheduleButton}
          />
          {pending.length > 0 ? (
            pending.map(renderCard)
          ) : (
            <Text style={styles.emptyText}>Nenhum treinamento pendente.</Text>
          )}

          <Text style={[styles.sectionTitle, styles.historyTitle]}>HISTÓRICO DE TREINAMENTOS</Text>
          {history.length > 0 ? (
            history.map(renderCard)
          ) : (
            <Text style={styles.emptyText}>Nenhum treinamento finalizado.</Text>
          )}
        </ScrollView>
      )}

      {companyId ? isEmployee ? (
        <EmployeeBottomNav activeTab="trainings" companyId={companyId} companyName={currentCompanyName} />
      ) : (
        <CompanyBottomNav
          companyId={companyId}
          companyName={currentCompanyName}
          companyAddress={companyAddress}
          activeTab="trainings"
        />
      ) : null}

      <Toast
        message={toastMessage ?? ''}
        visible={isToastVisible}
        onDismiss={handleDismissToast}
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
  underConstruction: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
  },
  content: {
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
  sectionTitle: {
    color: colors.brandDeep,
    fontSize: 15,
    fontWeight: '600',
    letterSpacing: 0.2,
    marginBottom: 12,
  },
  historyTitle: {
    marginTop: 16,
  },
  scheduleButton: {
    alignSelf: 'flex-start',
    marginBottom: 12,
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
    marginBottom: 12,
    minHeight: 60,
    paddingHorizontal: 12,
    paddingVertical: 10,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
  },
  cardPressed: {
    opacity: 0.85,
  },
  cardInfo: {
    flex: 1,
    gap: 2,
  },
  cardTitle: {
    color: colors.textDark,
    fontSize: 14,
    fontWeight: '500',
    flexWrap: 'wrap',
  },
  cardSubtitle: {
    color: colors.textDarkMuted,
    fontSize: 11,
  },
  badge: {
    alignItems: 'center',
    borderRadius: 6,
    minWidth: 76,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  badgeText: {
    color: colors.textDark,
    fontSize: 11,
    fontWeight: '500',
  },
  emptyText: {
    color: colors.textDarkMuted,
    fontSize: 13,
    marginBottom: 12,
  },
});
