import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Linking from 'expo-linking';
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
import { SecondaryHeader } from './secondary-header';
import { colors } from '@/constants/colors';
import { formatParticipants, formatTrainingDate, formatFileSize } from '@/lib/training-form';
import {
  getTraining,
  listTrainings,
  TrainingDetails,
  TrainingDisplayStatus,
  TrainingListItem,
  TRAINING_STATUS_BADGES,
} from '@/lib/trainings';

export { TRAINING_STATUS_BADGES };

export function TrainingBadge({ status }: { status: TrainingDisplayStatus }) {
  const badge = TRAINING_STATUS_BADGES[status];

  return (
    <View style={[styles.badge, { backgroundColor: badge.backgroundColor }]}>
      <Text style={[styles.badgeText, { color: badge.textColor }]}>{badge.label}</Text>
    </View>
  );
}

function initials(name: string): string {
  const words = name.trim().split(/\s+/);
  return (
    (words[0]?.[0] ?? '').toUpperCase() +
    (words.length > 1 ? words[words.length - 1][0].toUpperCase() : '')
  );
}

// ---------------------------------------------------------------------------
// Lista de Treinamentos (Modo Leitura — Proprietário e Funcionário)
// ---------------------------------------------------------------------------

type ListState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | {
      status: 'success';
      companyName: string;
      userRole?: 'CONSULTANT' | 'OWNER' | 'EMPLOYEE';
      trainings: TrainingListItem[];
    };

export function TrainingReaderList({
  companyId,
  companyName: initialCompanyName,
  userRole: explicitUserRole,
  onBack,
}: {
  companyId: string;
  companyName?: string;
  userRole?: 'CONSULTANT' | 'OWNER' | 'EMPLOYEE';
  onBack?: () => void;
}) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [state, setState] = useState<ListState>({ status: 'loading' });
  const [isRefreshing, setIsRefreshing] = useState(false);
  const version = useRef(0);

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
          userRole: explicitUserRole ?? data.userRole,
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
  }, [companyId, explicitUserRole]);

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
        explicitUserRole === 'EMPLOYEE'
          ? { pathname: '/home', params: { role: 'EMPLOYEE' } }
          : { pathname: '/home', params: { role: 'OWNER' } },
      );
    }
  }, [onBack, router, explicitUserRole]);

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

  const resolvedRole = state.status === 'success' ? state.userRole : explicitUserRole;
  const isEmployee = resolvedRole === 'EMPLOYEE';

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
      params: currentCompanyName ? { companyName: currentCompanyName } : {},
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
          <Text style={styles.cardTitle} numberOfLines={2}>
            {training.title}
          </Text>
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
      <SecondaryHeader companyName={currentCompanyName} title="Treinamentos" onBack={handleBack} />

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

      {/* Navegação inferior para retorno fácil ao início */}
      <View
        style={[
          styles.bottomBar,
          { paddingBottom: Math.max(insets.bottom, 10) },
        ]}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Voltar ao início"
          style={styles.navItem}
          onPress={() =>
            router.replace(
              isEmployee
                ? { pathname: '/home', params: { role: 'EMPLOYEE' } }
                : { pathname: '/home', params: { role: 'OWNER' } },
            )
          }
        >
          <MaterialCommunityIcons name="home-outline" size={24} color={colors.brandDeep} />
          <Text style={styles.navLabel}>Início</Text>
        </Pressable>
        <View
          accessibilityRole="tab"
          accessibilityState={{ selected: true }}
          style={styles.navItem}
        >
          <View style={styles.selectedTab}>
            <MaterialCommunityIcons name="school-outline" size={24} color={colors.brandDeep} />
          </View>
          <Text style={styles.navLabel}>Treinamentos</Text>
        </View>
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Detalhes do Treinamento (Modo Leitura — Proprietário e Funcionário)
// ---------------------------------------------------------------------------

type DetailState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'success'; training: TrainingDetails };

export function TrainingReaderDetail({
  companyId,
  trainingId,
  companyName: initialCompanyName,
  onBack,
}: {
  companyId: string;
  trainingId: string;
  companyName?: string;
  onBack?: () => void;
}) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [state, setState] = useState<DetailState>({ status: 'loading' });
  const version = useRef(0);

  const fetchDetail = useCallback(async () => {
    if (!companyId || !trainingId) return;
    const current = ++version.current;
    setState({ status: 'loading' });

    try {
      const training = await getTraining(companyId, trainingId);
      if (current === version.current) {
        setState({ status: 'success', training });
      }
    } catch (error) {
      if (current === version.current) {
        setState({
          status: 'error',
          message:
            error instanceof Error
              ? error.message
              : 'Não foi possível carregar os detalhes do treinamento.',
        });
      }
    }
  }, [companyId, trainingId]);

  const handleBack = useCallback(() => {
    if (onBack) {
      onBack();
      return;
    }
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace({
        pathname: `/companies/${companyId}/trainings` as any,
        params: initialCompanyName ? { companyName: initialCompanyName } : {},
      } as any);
    }
  }, [onBack, router, companyId, initialCompanyName]);

  useFocusEffect(
    useCallback(() => {
      void fetchDetail();

      if (Platform.OS === 'android') {
        const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
          handleBack();
          return true;
        });
        return () => subscription.remove();
      }
    }, [fetchDetail, handleBack]),
  );

  const training = state.status === 'success' ? state.training : null;
  const companyName = training?.companyName ?? initialCompanyName ?? undefined;
  const isEmployee = training?.userRole === 'EMPLOYEE';
  const isCompleted = training?.status === 'COMPLETED';

  const handleOpenPdf = (url: string) => {
    void Linking.openURL(url);
  };

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      <AppHeader />
      <SecondaryHeader companyName={companyName} title="Treinamento" onBack={handleBack} />

      {state.status === 'loading' ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.brandDeep} />
          <Text style={styles.mutedText}>Carregando treinamento...</Text>
        </View>
      ) : state.status === 'error' ? (
        <View style={styles.centered}>
          <MaterialCommunityIcons name="alert-circle-outline" size={48} color={colors.danger} />
          <Text accessibilityRole="alert" style={styles.errorText}>
            {state.message}
          </Text>
          <Button label="Tentar novamente" variant="outline-dark" onPress={fetchDetail} />
        </View>
      ) : training ? (
        <ScrollView
          contentContainerStyle={[
            styles.content,
            { paddingBottom: Math.max(32, insets.bottom + 20) },
          ]}
          showsVerticalScrollIndicator={false}
        >
          {/* Cartão de Informações Gerais */}
          <View style={styles.detailCard}>
            <View style={styles.detailHeaderRow}>
              <Text style={styles.detailTitle}>{training.title}</Text>
              <TrainingBadge status={training.displayStatus} />
            </View>

            <View style={styles.infoRow}>
              <MaterialCommunityIcons
                name="calendar-month-outline"
                size={18}
                color={colors.brandDeep}
              />
              <Text style={styles.infoLabel}>Data agendada:</Text>
              <Text style={styles.infoValue}>
                {formatTrainingDate(training.scheduledDate)}
              </Text>
            </View>

            {training.realizedDate ? (
              <View style={styles.infoRow}>
                <MaterialCommunityIcons
                  name="check-circle-outline"
                  size={18}
                  color={colors.brandDeep}
                />
                <Text style={styles.infoLabel}>Data de realização:</Text>
                <Text style={styles.infoValue}>
                  {formatTrainingDate(training.realizedDate)}
                </Text>
              </View>
            ) : null}
          </View>

          {/* Cartão de Material de Apoio (PDF) */}
          <View style={styles.detailCard}>
            <Text style={styles.cardSectionTitle}>MATERIAL DE APOIO</Text>
            {training.material && training.material.downloadUrl ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Visualizar material em PDF"
                onPress={() => handleOpenPdf(training.material!.downloadUrl)}
                style={({ pressed }) => [styles.pdfButton, pressed && styles.pdfButtonPressed]}
              >
                <MaterialCommunityIcons
                  name="file-pdf-box"
                  size={28}
                  color={colors.danger}
                />
                <View style={styles.pdfInfo}>
                  <Text style={styles.pdfButtonText}>Visualizar material (PDF)</Text>
                  {training.material.size ? (
                    <Text style={styles.pdfSizeText}>
                      {formatFileSize(training.material.size)}
                    </Text>
                  ) : null}
                </View>
                <MaterialCommunityIcons
                  name="open-in-new"
                  size={20}
                  color={colors.brandDeep}
                />
              </Pressable>
            ) : (
              <View style={styles.noMaterialRow}>
                <MaterialCommunityIcons
                  name="file-outline"
                  size={20}
                  color={colors.textDarkMuted}
                />
                <Text style={styles.noMaterialText}>Nenhum material anexado.</Text>
              </View>
            )}
          </View>

          {/* Cartão de Feedbacks */}
          <View style={styles.detailCard}>
            <Text style={styles.cardSectionTitle}>
              {isEmployee ? 'MEU FEEDBACK' : 'FEEDBACK DOS FUNCIONÁRIOS'}
            </Text>

            {!isCompleted ? (
              <View style={styles.feedbackPlaceholderRow}>
                <MaterialCommunityIcons
                  name="clock-outline"
                  size={20}
                  color={colors.textDarkMuted}
                />
                <Text style={styles.feedbackPlaceholderText}>
                  Os feedbacks serão registrados após a realização do treinamento.
                </Text>
              </View>
            ) : training.participants.length === 0 ? (
              <Text style={styles.feedbackEmptyText}>
                Nenhum feedback registrado para este treinamento.
              </Text>
            ) : (
              <View style={styles.participantsContainer}>
                {training.participants.map((participant) => (
                  <View key={participant.employeeId} style={styles.participantItem}>
                    <View style={styles.participantHeader}>
                      <View style={styles.participantAvatar}>
                        <Text style={styles.avatarText}>{initials(participant.name)}</Text>
                      </View>
                      <View style={styles.participantMeta}>
                        <Text style={styles.participantName}>{participant.name}</Text>
                        {participant.jobTitle ? (
                          <Text style={styles.participantJobTitle}>
                            {participant.jobTitle}
                          </Text>
                        ) : null}
                      </View>
                    </View>
                    <View style={styles.commentBox}>
                      <Text style={styles.commentText}>
                        {participant.comment && participant.comment.trim().length > 0
                          ? participant.comment
                          : 'Sem comentário informado.'}
                      </Text>
                    </View>
                  </View>
                ))}
              </View>
            )}
          </View>

          <Button
            label="Voltar para a lista"
            variant="outline-dark"
            onPress={handleBack}
            style={styles.backButton}
          />
        </ScrollView>
      ) : null}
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
    gap: 3,
  },
  cardTitle: {
    color: colors.textDark,
    fontSize: 14,
    fontWeight: '600',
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
    fontSize: 11,
    fontWeight: '600',
  },
  emptyText: {
    color: colors.textDarkMuted,
    fontSize: 13,
    marginBottom: 12,
  },
  detailCard: {
    backgroundColor: colors.white,
    borderColor: '#E8E8E8',
    borderRadius: 8,
    borderWidth: 1,
    elevation: 2,
    gap: 12,
    marginBottom: 14,
    padding: 16,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
  },
  detailHeaderRow: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: 10,
    justifyContent: 'space-between',
  },
  detailTitle: {
    color: colors.brandDeep,
    flex: 1,
    fontSize: 16,
    fontWeight: '700',
    lineHeight: 22,
  },
  infoRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  infoLabel: {
    color: colors.textDarkMuted,
    fontSize: 13,
  },
  infoValue: {
    color: colors.textDark,
    fontSize: 13,
    fontWeight: '600',
  },
  cardSectionTitle: {
    color: colors.brandDeep,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  pdfButton: {
    alignItems: 'center',
    backgroundColor: '#F8FAF9',
    borderColor: '#D4E2DE',
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  pdfButtonPressed: {
    backgroundColor: '#EDF4F1',
  },
  pdfInfo: {
    flex: 1,
  },
  pdfButtonText: {
    color: colors.brandDeep,
    fontSize: 13,
    fontWeight: '600',
  },
  pdfSizeText: {
    color: colors.textDarkMuted,
    fontSize: 11,
    marginTop: 2,
  },
  noMaterialRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 6,
  },
  noMaterialText: {
    color: colors.textDarkMuted,
    fontSize: 13,
  },
  feedbackPlaceholderRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 6,
  },
  feedbackPlaceholderText: {
    color: colors.textDarkMuted,
    fontSize: 12,
    flex: 1,
    lineHeight: 18,
  },
  feedbackEmptyText: {
    color: colors.textDarkMuted,
    fontSize: 13,
    paddingVertical: 6,
  },
  participantsContainer: {
    gap: 12,
  },
  participantItem: {
    backgroundColor: '#FAFCFB',
    borderColor: '#E8EFEA',
    borderRadius: 8,
    borderWidth: 1,
    gap: 8,
    padding: 12,
  },
  participantHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
  },
  participantAvatar: {
    alignItems: 'center',
    backgroundColor: colors.brandDeep,
    borderRadius: 16,
    height: 32,
    justifyContent: 'center',
    width: 32,
  },
  avatarText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: '700',
  },
  participantMeta: {
    flex: 1,
  },
  participantName: {
    color: colors.textDark,
    fontSize: 13,
    fontWeight: '600',
  },
  participantJobTitle: {
    color: colors.textDarkMuted,
    fontSize: 11,
  },
  commentBox: {
    backgroundColor: colors.white,
    borderColor: '#E2ECE7',
    borderRadius: 6,
    borderWidth: 1,
    padding: 10,
  },
  commentText: {
    color: colors.textDark,
    fontSize: 12,
    lineHeight: 18,
  },
  backButton: {
    alignSelf: 'stretch',
    marginTop: 8,
  },
  bottomBar: {
    backgroundColor: colors.white,
    borderTopColor: '#E8E8E8',
    borderTopWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-around',
    minHeight: 56,
    paddingTop: 8,
  },
  navItem: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
    minWidth: 64,
  },
  selectedTab: {
    alignItems: 'center',
    backgroundColor: colors.brandLime,
    borderRadius: 20,
    height: 40,
    justifyContent: 'center',
    width: 40,
  },
  navLabel: {
    color: colors.brandDeep,
    fontSize: 11,
    marginTop: 2,
  },
});
