import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useMemo, useRef, useState } from 'react';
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

import { AppHeader } from './app-header';
import { Button } from './button';
import { EmployeeBottomNav } from './employee-bottom-nav';
import { OwnerBottomNav } from './owner-bottom-nav';
import { SecondaryHeader } from './secondary-header';
import { TrainingBadge } from './training-badge';
import { colors } from '@/constants/colors';
import { formatParticipants, formatTrainingDate } from '@/lib/training-form';
import { listTrainings, TrainingListItem, TRAINING_STATUS_BADGES } from '@/lib/trainings';

type ListState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | {
      status: 'success';
      companyName: string;
      trainings: TrainingListItem[];
    };

export function TrainingReaderList({
  companyId,
  companyName: initialCompanyName,
  userRole = 'OWNER',
  onBack,
}: {
  companyId: string;
  companyName?: string;
  userRole?: 'OWNER' | 'EMPLOYEE' | 'CONSULTANT';
  onBack?: () => void;
}) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [state, setState] = useState<ListState>({ status: 'loading' });
  const [isRefreshing, setIsRefreshing] = useState(false);
  const version = useRef(0);

  const isEmployee = userRole === 'EMPLOYEE';

  const fetchList = useCallback(async () => {
    if (!companyId) return;
    const current = ++version.current;
    setState((prev) => (prev.status === 'success' ? prev : { status: 'loading' }));

    try {
      const data = await listTrainings(companyId);
      if (current === version.current) {
        setState({
          status: 'success',
          companyName: data.companyName,
          trainings: data.trainings,
        });
      }
    } catch (error) {
      if (current === version.current) {
        setState({
          status: 'error',
          message:
            error instanceof Error
              ? error.message
              : 'Não foi possível carregar os treinamentos. Tente novamente.',
        });
      }
    }
  }, [companyId]);

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      await fetchList();
    } finally {
      setIsRefreshing(false);
    }
  }, [fetchList]);

  const handleBack = useCallback(() => {
    if (onBack) {
      onBack();
      return;
    }
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace(
        isEmployee
          ? { pathname: '/home', params: { role: 'EMPLOYEE', id: companyId } }
          : { pathname: '/home', params: { role: 'OWNER', id: companyId } },
      );
    }
  }, [onBack, router, isEmployee, companyId]);

  useFocusEffect(
    useCallback(() => {
      void fetchList();

      if (Platform.OS === 'android') {
        const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
          handleBack();
          return true;
        });
        return () => subscription.remove();
      }
    }, [fetchList, handleBack]),
  );

  const currentCompanyName =
    (state.status === 'success' ? state.companyName : null) ?? initialCompanyName ?? undefined;

  const { pending, history } = useMemo(() => {
    const trainings = state.status === 'success' ? state.trainings : [];
    return {
      pending: trainings.filter((t) => t.displayStatus !== 'COMPLETED'),
      history: trainings.filter((t) => t.displayStatus === 'COMPLETED').reverse(),
    };
  }, [state]);

  const openDetail = (trainingId: string) => {
    router.push({
      pathname: `/companies/${companyId}/trainings/${trainingId}` as any,
      params: {
        ...(currentCompanyName ? { companyName: currentCompanyName } : {}),
        role: userRole,
      },
    } as any);
  };

  const renderCard = (training: TrainingListItem) => {
    return (
      <Pressable
        key={training.id}
        accessibilityRole="button"
        accessibilityLabel={`${training.title}, ${TRAINING_STATUS_BADGES[training.displayStatus].label}`}
        onPress={() => openDetail(training.id)}
        style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
      >
        <View style={styles.cardInfo}>
          <Text style={styles.cardTitle}>{training.title}</Text>
          <Text style={styles.cardSubtitle}>
            Agendado: {formatTrainingDate(training.scheduledDate)}
            {training.realizedDate ? ` · Realizado: ${formatTrainingDate(training.realizedDate)}` : ''}
            {!isEmployee && training.participantsCount > 0
              ? ` · ${formatParticipants(training.participantsCount)}`
              : ''}
          </Text>
        </View>
        <TrainingBadge status={training.displayStatus} />
      </Pressable>
    );
  };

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
          <Text accessibilityRole="alert" style={styles.errorText}>
            {state.message}
          </Text>
          <Button label="Tentar novamente" variant="outline-dark" onPress={fetchList} />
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
          <Text style={styles.sectionHeading}>TREINAMENTOS PENDENTES</Text>
          {pending.length > 0 ? (
            pending.map(renderCard)
          ) : (
            <Text style={styles.emptyText}>Nenhum treinamento pendente.</Text>
          )}

          <Text style={[styles.sectionHeading, styles.historyHeading]}>
            HISTÓRICO DE TREINAMENTOS
          </Text>
          {history.length > 0 ? (
            history.map(renderCard)
          ) : (
            <Text style={styles.emptyText}>Nenhum treinamento finalizado ainda.</Text>
          )}
        </ScrollView>
      )}

      {isEmployee ? (
        <EmployeeBottomNav
          activeTab="trainings"
          companyId={companyId}
          companyName={currentCompanyName}
        />
      ) : (
        <OwnerBottomNav
          activeTab="trainings"
          companyId={companyId}
          companyName={currentCompanyName}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: colors.surface,
    flex: 1,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 16,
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
  sectionHeading: {
    color: colors.brandDeep,
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.8,
    marginBottom: 12,
  },
  historyHeading: {
    marginTop: 16,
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
    marginBottom: 10,
    minHeight: 60,
    paddingHorizontal: 14,
    paddingVertical: 12,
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
    gap: 4,
  },
  cardTitle: {
    color: colors.textDark,
    fontSize: 14,
    fontWeight: '600',
    flexWrap: 'wrap',
  },
  cardSubtitle: {
    color: colors.textDarkMuted,
    fontSize: 11,
    flexWrap: 'wrap',
    lineHeight: 16,
  },
  emptyText: {
    color: colors.textDarkMuted,
    fontSize: 13,
    marginBottom: 12,
  },
});
