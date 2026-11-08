import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { AppHeader } from '@/components/app-header';
import { Button, ButtonGroup } from '@/components/button';
import { DatePickerField } from '@/components/date-picker-field';
import { SecondaryHeader } from '@/components/secondary-header';
import { TextField } from '@/components/text-field';
import {
  TrainingMaterialField,
  TrainingMaterialValue,
} from '@/components/training-material-field';
import { TrainingReaderDetail } from '@/components/training-reader';
import { colors } from '@/constants/colors';
import { useKeyboardAwareScroll } from '@/lib/use-keyboard-aware-scroll';
import { ApiError } from '@/lib/http-client';
import {
  COMMENT_MAX_LENGTH,
  TITLE_MAX_LENGTH,
  todayInSaoPaulo,
  validateComment,
  validateScheduledDate,
  validateTitle,
} from '@/lib/training-form';
import {
  deleteTraining,
  getTraining,
  TrainingDetails,
  TrainingDisplayStatus,
  updateTraining,
} from '@/lib/trainings';

type ScreenState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; training: TrainingDetails };

const STATUS_LABELS: Record<TrainingDisplayStatus, { label: string; backgroundColor: string }> = {
  SCHEDULED: { label: 'Agendado', backgroundColor: colors.answerNotApplicable },
  OVERDUE: { label: 'Atrasado', backgroundColor: colors.danger },
  COMPLETED: { label: 'Finalizado', backgroundColor: colors.brandLime },
};

export default function EditTrainingScreen() {
  const router = useRouter();
  const { scrollViewRef, viewportRef, onInputFocus, onScroll, onViewportLayout, bottomPadding } = useKeyboardAwareScroll();
  const {
    id: companyId,
    trainingId,
    companyName: companyNameParam,
    companyAddress,
    userRole,
  } = useLocalSearchParams<{
    id: string;
    trainingId: string;
    companyName?: string;
    companyAddress?: string;
    userRole?: 'CONSULTANT' | 'OWNER' | 'EMPLOYEE';
  }>();

  const today = useMemo(() => todayInSaoPaulo(), []);
  const [state, setState] = useState<ScreenState>({ status: 'loading' });
  const [title, setTitle] = useState('');
  const [scheduledDate, setScheduledDate] = useState<string | null>(null);
  const [realized, setRealized] = useState(false);
  const [comments, setComments] = useState<Record<string, string>>({});
  const [focusedCommentId, setFocusedCommentId] = useState<string | null>(null);
  const [material, setMaterial] = useState<TrainingMaterialValue>(null);
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isDeleteVisible, setIsDeleteVisible] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const training = state.status === 'ready' ? state.training : null;
  const companyName = training?.companyName ?? companyNameParam ?? undefined;

  const load = useCallback(async () => {
    if (!companyId || !trainingId) return;

    try {
      const details = await getTraining(companyId, trainingId);
      setTitle(details.title);
      setScheduledDate(details.scheduledDate);
      setRealized(details.status === 'COMPLETED');
      setComments(
        Object.fromEntries(
          details.participants.map((participant) => [
            participant.employeeId,
            participant.comment ?? '',
          ]),
        ),
      );
      setMaterial(details.material ? { kind: 'existing', material: details.material } : null);
      setTouched({});
      setState({ status: 'ready', training: details });
    } catch (error) {
      setState({
        status: 'error',
        message:
          error instanceof ApiError
            ? error.message
            : 'Não foi possível carregar o treinamento. Tente novamente.',
      });
    }
  }, [companyId, trainingId]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const retry = () => {
    setState({ status: 'loading' });
    void load();
  };

  const goToList = useCallback(
    (params: Record<string, string> = {}) => {
      if (!companyId) return;
      router.dismissTo({
        pathname: `/companies/${companyId}/trainings` as any,
        params: {
          ...(companyName ? { companyName } : {}),
          ...(companyAddress ? { companyAddress } : {}),
          ...params,
        },
      } as any);
    },
    [companyAddress, companyId, companyName, router],
  );

  const handleBack = useCallback(() => goToList(), [goToList]);

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      handleBack();
      return true;
    });
    return () => subscription.remove();
  }, [handleBack]);

  const participants = training?.participants ?? [];
  const titleError = validateTitle(title);
  const dateError = validateScheduledDate(scheduledDate, today, {
    allowPast: realized || scheduledDate === training?.scheduledDate,
  });
  const commentErrors = Object.fromEntries(
    participants.map((participant) => [
      participant.employeeId,
      validateComment(comments[participant.employeeId]),
    ]),
  );
  const hasCommentError = Object.values(commentErrors).some(Boolean);
  const hasNoParticipants = realized && participants.length === 0;
  const blockedReason = titleError
    ? titleError
    : dateError
      ? dateError
      : hasNoParticipants
        ? 'A empresa não possui funcionários para avaliar.'
        : realized && hasCommentError
          ? 'Preencha o comentário de todos os participantes para salvar.'
          : null;

  const touch = (key: string) => setTouched((current) => ({ ...current, [key]: true }));

  const handleSave = async () => {
    if (!companyId || !trainingId || !training || !scheduledDate || blockedReason) return;

    setErrorMessage(null);
    setIsSaving(true);

    try {
      await updateTraining(companyId, trainingId, {
        title,
        scheduledDate,
        realized,
        participants: participants.map((participant) => ({
          employeeId: participant.employeeId,
          comment: comments[participant.employeeId] ?? '',
        })),
        file: material?.kind === 'new' ? material.file : null,
        removeMaterial: Boolean(training.material) && material === null,
      });
      goToList({ feedback: 'updated', feedbackAt: Date.now().toString() });
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError
          ? error.messages.join('\n')
          : 'Não foi possível salvar o treinamento. Tente novamente.',
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!companyId || !trainingId || isDeleting) return;

    setIsDeleting(true);
    setDeleteError(null);

    try {
      await deleteTraining(companyId, trainingId);
      setIsDeleteVisible(false);
      goToList({ feedback: 'deleted', feedbackAt: Date.now().toString() });
    } catch (error) {
      setDeleteError(
        error instanceof ApiError ? error.message : 'Não foi possível excluir o treinamento.',
      );
    } finally {
      setIsDeleting(false);
    }
  };

  const isBusy = isSaving || isDeleting;

  if (userRole === 'OWNER' || userRole === 'EMPLOYEE') {
    return (
      <TrainingReaderDetail
        companyId={companyId}
        trainingId={trainingId}
        companyName={companyNameParam}
        userRole={userRole}
      />
    );
  }

  if (state.status === 'ready' && !state.training.canManage) {
    return (
      <TrainingReaderDetail
        companyId={companyId}
        trainingId={trainingId}
        companyName={companyName}
        userRole={state.training.userRole}
      />
    );
  }

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      <AppHeader />
      <SecondaryHeader companyName={companyName} title="Editar treinamento" onBack={handleBack} />

      {state.status === 'loading' ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.brandDeep} />
          <Text style={styles.mutedText}>Carregando treinamento...</Text>
        </View>
      ) : state.status === 'error' ? (
        <View style={styles.centered}>
          <MaterialCommunityIcons name="alert-circle-outline" size={48} color={colors.danger} />
          <Text style={styles.errorCenteredText}>{state.message}</Text>
          <Button label="Tentar novamente" variant="outline-dark" onPress={retry} />
        </View>
      ) : (
        <View ref={viewportRef} onLayout={onViewportLayout} style={styles.formArea}>
          <ScrollView
            ref={scrollViewRef}
            automaticallyAdjustKeyboardInsets
            contentContainerStyle={[styles.content, { paddingBottom: bottomPadding }]}
            keyboardShouldPersistTaps="handled"
            onScroll={onScroll}
            scrollEventThrottle={16}
            showsVerticalScrollIndicator={false}
          >
          {errorMessage ? (
            <View accessibilityRole="alert" style={styles.errorBox}>
              <MaterialCommunityIcons name="alert-circle-outline" size={20} color={colors.danger} />
              <Text style={styles.errorText}>{errorMessage}</Text>
            </View>
          ) : null}

          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>INFORMAÇÕES</Text>
            <View
              style={[
                styles.badge,
                { backgroundColor: STATUS_LABELS[state.training.displayStatus].backgroundColor },
              ]}
            >
              <Text style={styles.badgeText}>
                {STATUS_LABELS[state.training.displayStatus].label}
              </Text>
            </View>
          </View>

          <TextField
            label="Nome"
            required
            variant="light"
            value={title}
            onChangeText={setTitle}
            onFocus={onInputFocus}
            onBlur={() => touch('title')}
            maxLength={TITLE_MAX_LENGTH}
            showLimitReached
            placeholder="Ex: Boas práticas de manipulação"
            error={touched.title ? titleError : undefined}
            editable={!isBusy}
          />

          <DatePickerField
            label="Data"
            required
            value={scheduledDate}
            onChange={(date) => {
              setScheduledDate(date);
              touch('date');
            }}
            today={today}
            error={touched.date ? dateError : undefined}
            disabled={isBusy}
          />

          <TrainingMaterialField
            value={material}
            onChange={setMaterial}
            onError={setErrorMessage}
            disabled={isBusy}
          />

          <Text style={[styles.sectionTitle, styles.sectionSpacing]}>REALIZAÇÃO</Text>
          <View accessibilityRole="radiogroup" style={styles.optionsRow}>
            {[
              { value: false, label: 'Não realizado' },
              { value: true, label: 'Realizado' },
            ].map((option) => {
              const isSelected = realized === option.value;
              return (
                <Pressable
                  key={option.label}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: isSelected, disabled: isBusy }}
                  disabled={isBusy}
                  onPress={() => setRealized(option.value)}
                  style={[
                    styles.option,
                    isSelected
                      ? option.value
                        ? styles.optionRealized
                        : styles.optionNotRealized
                      : styles.optionIdle,
                  ]}
                >
                  <Text style={styles.optionLabel}>{option.label}</Text>
                </Pressable>
              );
            })}
          </View>

          {realized ? (
            <>
              <Text style={[styles.sectionTitle, styles.sectionSpacing]}>
                FEEDBACK DOS PARTICIPANTES
              </Text>
              {participants.length === 0 ? (
                <Text style={styles.mutedText}>
                  Nenhum funcionário ativo cadastrado nesta empresa.
                </Text>
              ) : (
                participants.map((participant) => {
                  const key = participant.employeeId;
                  const error = touched[key] ? commentErrors[key] : undefined;
                  return (
                    <View key={key} style={styles.participantCard}>
                      <Text style={styles.participantName}>{participant.name}</Text>
                      {participant.jobTitle ? (
                        <Text style={styles.participantRole}>{participant.jobTitle}</Text>
                      ) : null}
                      <View
                        style={[
                          styles.commentBox,
                          error ? styles.commentBoxError : null,
                          focusedCommentId === key && !error ? styles.commentBoxFocused : null,
                        ]}
                      >
                        <Text style={styles.commentLabel}>
                          Comentário<Text style={styles.asterisk}> *</Text>
                        </Text>
                        <TextInput
                          accessibilityLabel={`Comentário sobre ${participant.name}`}
                          editable={!isBusy}
                          maxLength={COMMENT_MAX_LENGTH}
                          multiline
                          onBlur={() => {
                            touch(key);
                            setFocusedCommentId(null);
                          }}
                          onChangeText={(text) =>
                            setComments((current) => ({ ...current, [key]: text }))
                          }
                          onFocus={(event) => {
                            setFocusedCommentId(key);
                            onInputFocus(event);
                          }}
                          placeholder="Descreva o desempenho do funcionário no treinamento..."
                          placeholderTextColor={colors.textDarkMuted}
                          style={styles.commentInput}
                          value={comments[key] ?? ''}
                        />
                      </View>
                      {error ? <Text style={styles.fieldError}>{error}</Text> : null}
                    </View>
                  );
                })
              )}
            </>
          ) : null}

          {blockedReason ? <Text style={styles.blockedText}>{blockedReason}</Text> : null}

          <ButtonGroup style={styles.buttonRow}>
            <Button
              label="Cancelar"
              variant="outline-dark"
              onPress={handleBack}
              disabled={isBusy}
            />
            <Button
              label="Salvar"
              variant="dark"
              onPress={handleSave}
              loading={isSaving}
              disabled={Boolean(blockedReason) || isDeleting}
            />
          </ButtonGroup>

          <Pressable
            accessibilityRole="button"
            disabled={isBusy}
            onPress={() => {
              setDeleteError(null);
              setIsDeleteVisible(true);
            }}
            style={({ pressed }) => [styles.deleteLink, pressed && styles.pressed]}
          >
            <MaterialCommunityIcons name="trash-can-outline" size={18} color={colors.danger} />
            <Text style={styles.deleteLinkText}>Excluir treinamento</Text>
          </Pressable>
          </ScrollView>
        </View>
      )}

      <Modal
        transparent
        animationType="fade"
        visible={isDeleteVisible}
        onRequestClose={() => {
          if (!isDeleting) setIsDeleteVisible(false);
        }}
      >
        <View style={styles.overlay}>
          <View style={styles.confirmation} accessibilityViewIsModal>
            <Text accessibilityRole="header" style={styles.confirmationTitle}>
              Deseja excluir {training?.title}?
            </Text>
            <Text style={styles.confirmationText}>
              O treinamento sairá da lista da empresa, junto com os comentários registrados.
            </Text>
            {deleteError ? (
              <Text accessibilityRole="alert" style={styles.fieldError}>
                {deleteError}
              </Text>
            ) : null}
            <ButtonGroup style={styles.confirmationActions}>
              <Button
                label="Cancelar"
                variant="neutral"
                disabled={isDeleting}
                onPress={() => setIsDeleteVisible(false)}
              />
              <Button
                label="Excluir"
                variant="danger"
                loading={isDeleting}
                onPress={handleDelete}
              />
            </ButtonGroup>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: colors.surface,
    flex: 1,
  },
  formArea: {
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
  errorCenteredText: {
    color: colors.danger,
    fontSize: 13,
    lineHeight: 18,
    textAlign: 'center',
  },
  errorBox: {
    alignItems: 'center',
    backgroundColor: '#FDE8E8',
    borderRadius: 8,
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
    padding: 12,
  },
  errorText: {
    color: colors.danger,
    flex: 1,
    fontSize: 13,
  },
  sectionHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sectionTitle: {
    color: colors.brandDeep,
    fontSize: 15,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  sectionSpacing: {
    marginBottom: 12,
    marginTop: 12,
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
  optionsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  option: {
    alignItems: 'center',
    borderRadius: 6,
    flex: 1,
    justifyContent: 'center',
    minHeight: 44,
    paddingHorizontal: 4,
  },
  optionIdle: {
    backgroundColor: colors.answerIdle,
  },
  optionRealized: {
    backgroundColor: colors.brandLime,
  },
  optionNotRealized: {
    backgroundColor: colors.answerNotApplicable,
  },
  optionLabel: {
    color: colors.textDark,
    fontSize: 13,
    fontWeight: '500',
  },
  participantCard: {
    backgroundColor: colors.white,
    borderRadius: 8,
    marginBottom: 12,
    padding: 12,
  },
  participantName: {
    color: colors.textDark,
    fontSize: 14,
    fontWeight: '600',
  },
  participantRole: {
    color: colors.textDarkMuted,
    fontSize: 13,
    marginTop: 2,
  },
  commentBox: {
    borderColor: '#DFE4EA',
    borderRadius: 6,
    borderWidth: 2,
    marginTop: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  commentBoxError: {
    borderColor: colors.danger,
  },
  commentBoxFocused: {
    borderColor: colors.brandDeep,
  },
  commentLabel: {
    color: colors.brandDeep,
    fontSize: 13,
    fontWeight: '600',
  },
  asterisk: {
    color: colors.danger,
  },
  commentInput: {
    color: colors.brandDeep,
    fontSize: 15,
    lineHeight: 21,
    minHeight: 44,
    padding: 0,
    paddingTop: 2,
    textAlignVertical: 'top',
  },
  fieldError: {
    color: colors.danger,
    fontSize: 11,
    marginTop: 4,
  },
  blockedText: {
    color: colors.textDarkMuted,
    fontSize: 12,
    marginTop: 8,
  },
  buttonRow: {
    gap: 16,
    marginTop: 12,
  },
  deleteLink: {
    alignItems: 'center',
    alignSelf: 'center',
    flexDirection: 'row',
    gap: 6,
    marginTop: 20,
    minHeight: 44,
    paddingHorizontal: 12,
  },
  deleteLinkText: {
    color: colors.danger,
    fontSize: 13,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.6,
  },
  overlay: {
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
    flex: 1,
    justifyContent: 'center',
    padding: 20,
  },
  confirmation: {
    backgroundColor: colors.white,
    borderRadius: 8,
    gap: 16,
    maxWidth: 360,
    padding: 20,
    width: '100%',
  },
  confirmationTitle: {
    color: colors.brandDeep,
    fontSize: 17,
    fontWeight: '600',
    textAlign: 'center',
  },
  confirmationText: {
    color: colors.textDark,
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
  },
  confirmationActions: {
    gap: 8,
  },
});
