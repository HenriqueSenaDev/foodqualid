import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, ButtonGroup } from '@/components/button';
import { AppHeader } from '@/components/app-header';
import { ChecklistHeader } from '@/components/checklist-header';
import { ChecklistAnswerField } from '@/components/checklists/checklist-answer-field';
import { CompanyBottomNav } from '@/components/company-bottom-nav';
import { colors } from '@/constants/colors';
import { ApiError } from '@/lib/http-client';
import {
  ChecklistAnswerType,
  ChecklistDetail,
  ChecklistItemDetail,
  formatChecklistDate,
  getChecklist,
  updateChecklist,
} from '@/lib/checklists';
import {
  ChecklistAnswerDraft,
  ChecklistDrafts,
  collectChecklistChanges,
  createChecklistDrafts,
  selectDraftAnswerType,
} from '@/lib/checklist-edit';
import { pickChecklistPhoto } from '@/lib/checklist-photo';
import { useKeyboardAwareScroll } from '@/lib/use-keyboard-aware-scroll';

type ScreenState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; checklist: ChecklistDetail };

const ANSWER_LABEL: Record<ChecklistAnswerType, string> = {
  COMPLIANT: 'Conforme',
  NON_COMPLIANT: 'Não conforme',
  NOT_APPLICABLE: 'N/A',
};

const ANSWER_COLOR: Record<ChecklistAnswerType, string> = {
  COMPLIANT: colors.brandDeep,
  NON_COMPLIANT: colors.danger,
  NOT_APPLICABLE: '#926500',
};

const ANSWER_BACKGROUND: Record<ChecklistAnswerType, string> = {
  COMPLIANT: '#EAF5B9',
  NON_COMPLIANT: '#FFF0EC',
  NOT_APPLICABLE: '#FFF3D2',
};

/**
 * Detalhe do checklist preenchido.
 *
 * - Proprietário (role OWNER, padrão) e Consultora (role CONSULTANT): mesma
 *   visualização somente leitura.
 * - Consultora com `mode=edit` (lápis do histórico): edita respostas,
 *   observações e fotos com os mesmos campos de "Responder checklist". A data
 *   da inspeção e a autoria não mudam; ao salvar volta para a listagem, que é
 *   recarregada, com o aviso de sucesso. Em caso de erro a edição continua
 *   aberta com a mensagem.
 */
export default function ChecklistDetailScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    scrollViewRef,
    viewportRef,
    onInputFocus,
    onScroll,
    onViewportLayout,
    bottomPadding,
  } = useKeyboardAwareScroll();
  const { id: companyId, checklistId, companyName, role, mode } = useLocalSearchParams<{
    id: string;
    checklistId: string;
    companyName?: string;
    role?: string;
    mode?: string;
  }>();
  const isConsultant = role === 'CONSULTANT';
  const isEditing = isConsultant && mode === 'edit';
  const [state, setState] = useState<ScreenState>({ status: 'loading' });
  const [drafts, setDrafts] = useState<ChecklistDrafts | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!companyId || !checklistId) {
      setState({ status: 'error', message: 'Checklist não encontrado.' });
      return;
    }
    setState((current) => current.status === 'ready' ? current : { status: 'loading' });
    try {
      const checklist = await getChecklist(companyId, checklistId);
      setState({ status: 'ready', checklist });
      // O rascunho nasce do checklist salvo e é mantido se a tela recarregar.
      if (isEditing) setDrafts((current) => current ?? createChecklistDrafts(checklist));
    } catch (error) {
      setState({
        status: 'error',
        message: error instanceof ApiError
          ? error.message
          : 'Não foi possível carregar o checklist. Tente novamente.',
      });
    }
  }, [companyId, checklistId, isEditing]);

  useFocusEffect(useCallback(() => { void load(); }, [load]));

  const goBack = useCallback(() => {
    if (isConsultant) {
      router.dismissTo({
        pathname: `/companies/${companyId}/checklist-categories` as any,
        params: companyName ? { companyName } : {},
      } as any);
      return;
    }
    router.replace({
      pathname: `/companies/${companyId}/checklists` as any,
      params: { role: 'OWNER', ...(companyName ? { companyName } : {}) },
    } as any);
  }, [companyId, companyName, isConsultant, router]);

  useFocusEffect(
    useCallback(() => {
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        if (!submitting) goBack();
        return true;
      });
      return () => subscription.remove();
    }, [goBack, submitting]),
  );

  const changes = useMemo(
    () => state.status === 'ready' && drafts ? collectChecklistChanges(state.checklist, drafts) : [],
    [state, drafts],
  );

  const updateDraft = (itemId: string, update: (draft: ChecklistAnswerDraft) => ChecklistAnswerDraft) => {
    setSubmitError(null);
    setDrafts((current) => current && current[itemId]
      ? { ...current, [itemId]: update(current[itemId]) }
      : current);
  };

  const pickPhoto = async (itemId: string) => {
    setPhotoError(null);
    const result = await pickChecklistPhoto(`photo-${itemId}.jpg`);
    if (result.status === 'picked') {
      updateDraft(itemId, (draft) => ({ ...draft, newPhoto: result.photo }));
    } else if (result.status === 'error') {
      setPhotoError(result.message);
    }
  };

  const handleSave = async () => {
    if (!companyId || !checklistId || changes.length === 0) return;

    setSubmitting(true);
    setSubmitError(null);
    try {
      await updateChecklist(companyId, checklistId, changes);
      router.dismissTo({
        pathname: `/companies/${companyId}/checklist-categories` as any,
        params: {
          checklistUpdated: Date.now().toString(),
          ...(companyName ? { companyName } : {}),
        },
      } as any);
    } catch (error) {
      setSubmitError(
        error instanceof ApiError
          ? error.message
          : 'Não foi possível salvar as alterações do checklist. Tente novamente.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const draftPhoto = (item: ChecklistItemDetail, draft: ChecklistAnswerDraft) => {
    if (draft.newPhoto) return { uri: draft.newPhoto.uri };
    if (draft.keepsCurrentPhoto && item.answer.photo) return { uri: item.answer.photo.downloadUrl };
    return null;
  };

  const renderViewContent = (checklist: ChecklistDetail) => (
    <>
      {checklist.categories.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.bodyText}>Este checklist não possui categorias respondidas.</Text>
        </View>
      ) : checklist.categories.map((category, index) => (
        <View key={category.id} style={styles.categoryCard}>
          <View style={styles.categoryHeading}>
            <View style={styles.categoryTitleWrap}>
              <Text style={styles.categoryIndex}>CATEGORIA {index + 1}</Text>
              <Text style={styles.categoryTitle}>{category.name}</Text>
            </View>
            <Text style={styles.itemCount}>{category.items.length} {category.items.length === 1 ? 'item' : 'itens'}</Text>
          </View>
          {category.notes ? <Text style={styles.categoryNotes}>{category.notes}</Text> : null}

          {category.items.map((item) => (
            <View key={item.id} style={styles.item}>
              <Text style={styles.itemStatement}>{item.statement}</Text>
              <View style={[styles.answerBadge, { backgroundColor: ANSWER_BACKGROUND[item.answer.type] }]}>
                <MaterialCommunityIcons
                  name={item.answer.type === 'COMPLIANT' ? 'check-circle-outline' : item.answer.type === 'NON_COMPLIANT' ? 'close-circle-outline' : 'minus-circle-outline'}
                  size={17}
                  color={ANSWER_COLOR[item.answer.type]}
                />
                <Text style={[styles.answerText, { color: ANSWER_COLOR[item.answer.type] }]}>
                  {ANSWER_LABEL[item.answer.type]}
                </Text>
              </View>
              {item.answer.notes ? (
                <View style={styles.notesBlock}>
                  <Text style={styles.metaLabel}>OBSERVAÇÃO</Text>
                  <Text style={styles.bodyText}>{item.answer.notes}</Text>
                </View>
              ) : null}
              {item.answer.photo ? (
                <View style={styles.photoBlock}>
                  <Text style={styles.metaLabel}>FOTO</Text>
                  {item.answer.photo.downloadUrl ? (
                    <Image
                      accessibilityLabel={`Foto para ${item.statement}`}
                      source={{ uri: item.answer.photo.downloadUrl }}
                      resizeMode="cover"
                      style={styles.photo}
                    />
                  ) : (
                    <Text style={styles.bodyText}>Foto indisponível no momento.</Text>
                  )}
                </View>
              ) : null}
            </View>
          ))}
        </View>
      ))}
      <Button label="Voltar para a lista" variant="outline-dark" onPress={goBack} style={styles.backButton} />
    </>
  );

  const renderEditContent = (checklist: ChecklistDetail, currentDrafts: ChecklistDrafts) => (
    <View>
      {checklist.categories.map((category) => (
        <View key={category.id}>
          <Text style={styles.editCategoryName}>{category.name.toUpperCase()}</Text>
          {category.items.map((item, itemIndex) => {
            const draft = currentDrafts[item.id];
            if (!draft) return null;

            return (
              <ChecklistAnswerField
                key={item.id}
                number={itemIndex + 1}
                statement={item.statement}
                type={draft.type}
                notes={draft.notes}
                photo={draftPhoto(item, draft)}
                style={styles.editItemCard}
                onSelectType={(type) => updateDraft(item.id, (current) => selectDraftAnswerType(current, type, item.answer))}
                onChangeNotes={(notes) => updateDraft(item.id, (current) => ({ ...current, notes }))}
                onPickPhoto={() => void pickPhoto(item.id)}
                onRemovePhoto={() => updateDraft(item.id, (current) => ({
                  ...current,
                  newPhoto: undefined,
                  keepsCurrentPhoto: false,
                }))}
                onNotesFocus={onInputFocus}
              />
            );
          })}
        </View>
      ))}
      {photoError ? <Text style={styles.editErrorText}>{photoError}</Text> : null}
      {submitError ? <Text style={styles.editErrorText}>{submitError}</Text> : null}
      <ButtonGroup style={styles.footer}>
        <Button label="Cancelar" variant="outline-dark" disabled={submitting} onPress={goBack} />
        <Button
          label="Salvar alterações"
          variant="dark"
          disabled={changes.length === 0}
          loading={submitting}
          onPress={() => void handleSave()}
        />
      </ButtonGroup>
    </View>
  );

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      <AppHeader />
      <ChecklistHeader
        companyName={companyName || undefined}
        title={isEditing ? 'Editar checklist' : 'Checklist operacional'}
        onBack={goBack}
      />

      {state.status === 'loading' || (isEditing && state.status === 'ready' && !drafts) ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.brandDeep} />
          <Text style={styles.bodyText}>Carregando checklist...</Text>
        </View>
      ) : state.status === 'error' ? (
        <View style={styles.centered}>
          <MaterialCommunityIcons name="alert-circle-outline" size={42} color={colors.danger} />
          <Text style={styles.errorText}>{state.message}</Text>
          <Button label="Tentar novamente" variant="outline-dark" onPress={() => void load()} />
        </View>
      ) : (
        <View ref={viewportRef} onLayout={onViewportLayout} style={styles.scrollArea}>
          <ScrollView
            ref={scrollViewRef}
            automaticallyAdjustKeyboardInsets
            contentContainerStyle={[
              styles.content,
              { paddingBottom: isEditing ? bottomPadding : Math.max(24, insets.bottom + 16) },
            ]}
            keyboardShouldPersistTaps="handled"
            onScroll={onScroll}
            scrollEventThrottle={16}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.infoCard}>
              <Text style={styles.infoLabel}>DATA DE REALIZAÇÃO</Text>
              <Text style={styles.infoValue}>{formatChecklistDate(state.checklist.createdAt)}</Text>
            </View>

            {isEditing && drafts
              ? renderEditContent(state.checklist, drafts)
              : renderViewContent(state.checklist)}
          </ScrollView>
        </View>
      )}
      {isConsultant && companyId ? (
        <CompanyBottomNav companyId={companyId} companyName={companyName || undefined} activeTab="checklists" />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: colors.surface, flex: 1 },
  scrollArea: { flex: 1 },
  content: { gap: 14, paddingHorizontal: 20, paddingTop: 18 },
  centered: { alignItems: 'center', flex: 1, gap: 14, justifyContent: 'center', paddingHorizontal: 28 },
  infoCard: { backgroundColor: colors.brandDeep, borderRadius: 8, gap: 5, padding: 14 },
  infoLabel: { color: colors.fieldLabel, fontSize: 10, fontWeight: '500' },
  infoValue: { color: colors.white, fontSize: 14, fontWeight: '600' },
  categoryCard: { backgroundColor: colors.white, borderRadius: 8, elevation: 2, padding: 14 },
  categoryHeading: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  categoryTitleWrap: { flex: 1, gap: 4 },
  categoryIndex: { color: colors.textDarkMuted, fontSize: 9, fontWeight: '600', letterSpacing: 0.4 },
  categoryTitle: { color: colors.brandDeep, fontSize: 16, fontWeight: '600' },
  itemCount: { color: colors.textDarkMuted, fontSize: 10 },
  categoryNotes: { color: colors.textDarkMuted, fontSize: 12, marginTop: 8 },
  item: { borderTopColor: '#E8E8E8', borderTopWidth: 1, gap: 9, marginTop: 12, paddingTop: 12 },
  itemStatement: { color: colors.textDark, fontSize: 13, lineHeight: 19 },
  answerBadge: { alignSelf: 'flex-start', alignItems: 'center', borderRadius: 14, flexDirection: 'row', gap: 6, paddingHorizontal: 10, paddingVertical: 6 },
  answerText: { fontSize: 11, fontWeight: '600' },
  notesBlock: { gap: 4 },
  metaLabel: { color: colors.textDarkMuted, fontSize: 9, fontWeight: '600', letterSpacing: 0.3 },
  bodyText: { color: colors.textDark, fontSize: 12, lineHeight: 18 },
  photoBlock: { gap: 7 },
  photo: { backgroundColor: '#E8E8E8', borderRadius: 6, height: 200, width: '100%' },
  emptyCard: { alignItems: 'center', backgroundColor: colors.white, borderRadius: 8, padding: 20 },
  errorText: { color: colors.danger, fontSize: 14, textAlign: 'center' },
  backButton: { alignSelf: 'stretch', marginTop: 8 },
  // Edição: mesmos espaçamentos da tela "Responder checklist" (new.tsx).
  editCategoryName: { color: colors.brandDeep, fontSize: 15, fontWeight: '600', letterSpacing: 0.2, marginBottom: 12, marginTop: 10 },
  editItemCard: { backgroundColor: colors.white, borderRadius: 8, marginBottom: 12, padding: 12 },
  editErrorText: { color: colors.danger, fontSize: 13, lineHeight: 18, marginBottom: 8, textAlign: 'center' },
  footer: { gap: 12, marginTop: 8 },
});
