import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { ChecklistHeader } from '@/components/checklist-header';
import { colors } from '@/constants/colors';
import {
  ChecklistAnswerType,
  ChecklistTemplate,
  calculateConformity,
  createChecklist,
  getChecklistTemplate,
} from '@/lib/checklists';
import { ApiError } from '@/lib/http-client';

type Answer = { type: ChecklistAnswerType; notes: string };

type ScreenState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; template: ChecklistTemplate };

const OPTIONS: { type: ChecklistAnswerType; label: string }[] = [
  { type: 'COMPLIANT', label: 'Conforme' },
  { type: 'NON_COMPLIANT', label: 'Não conforme' },
  { type: 'NOT_APPLICABLE', label: 'N/A' },
];

const OPTION_SELECTED_STYLE = {
  COMPLIANT: { backgroundColor: colors.brandLime },
  NON_COMPLIANT: { backgroundColor: colors.danger },
  NOT_APPLICABLE: { backgroundColor: colors.answerNotApplicable },
} as const;

export default function NewChecklistScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id: companyId } = useLocalSearchParams<{ id: string }>();

  const [state, setState] = useState<ScreenState>({ status: 'loading' });
  const [categoryIndex, setCategoryIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, Answer>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!companyId) {
      return;
    }

    let active = true;

    getChecklistTemplate(companyId)
      .then((template) => {
        if (active) {
          setState({ status: 'ready', template });
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setState({
            status: 'error',
            message:
              error instanceof ApiError
                ? error.message
                : 'Não foi possível carregar as categorias do checklist.',
          });
        }
      });

    return () => {
      active = false;
    };
  }, [companyId, attempt]);

  const handleRetry = useCallback(() => {
    setState({ status: 'loading' });
    setAttempt((current) => current + 1);
  }, []);

  const categories = state.status === 'ready' ? state.template.categories : [];
  const category = categories[categoryIndex];
  const isLastCategory = categoryIndex === categories.length - 1;

  const isCategoryComplete = useMemo(
    () => (category ? category.items.every((item) => answers[item.id]) : false),
    [category, answers],
  );

  const conformity = useMemo(
    () => calculateConformity(Object.values(answers).map((answer) => answer.type)),
    [answers],
  );

  const goBackToList = useCallback(() => {
    router.replace(`/companies/${companyId}/checklist-categories` as any);
  }, [router, companyId]);

  const selectType = (itemId: string, type: ChecklistAnswerType) => {
    setAnswers((current) => ({
      ...current,
      [itemId]: { type, notes: type === 'NON_COMPLIANT' ? (current[itemId]?.notes ?? '') : '' },
    }));
  };

  const changeNotes = (itemId: string, notes: string) => {
    setAnswers((current) => ({ ...current, [itemId]: { ...current[itemId], notes } }));
  };

  const handleAdvance = async () => {
    if (!isLastCategory) {
      setCategoryIndex((index) => index + 1);
      return;
    }

    if (!companyId) {
      return;
    }

    setSubmitting(true);
    setSubmitError(null);

    try {
      await createChecklist(
        companyId,
        Object.entries(answers).map(([itemId, answer]) => ({
          itemId,
          type: answer.type,
          notes: answer.notes,
        })),
      );
      router.replace({
        pathname: `/companies/${companyId}/checklist-categories` as any,
        params: { checklistCreated: Date.now().toString() },
      } as any);
    } catch (error) {
      setSubmitError(
        error instanceof ApiError
          ? error.message
          : 'Não foi possível salvar o checklist. Tente novamente.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelOrPrevious = () => {
    if (categoryIndex > 0) {
      setCategoryIndex((index) => index - 1);
      return;
    }

    goBackToList();
  };

  const renderBody = () => {
    if (state.status === 'loading') {
      return (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.brandDeep} />
        </View>
      );
    }

    if (state.status === 'error') {
      return (
        <View style={styles.centered}>
          <Text style={styles.errorText}>{state.message}</Text>
          <Button label="Tentar novamente" variant="outline-dark" onPress={handleRetry} />
        </View>
      );
    }

    if (!category) {
      return (
        <View style={styles.centered}>
          <Text style={styles.emptyText}>
            Cadastre ao menos uma categoria com itens para iniciar uma inspeção.
          </Text>
          <Button label="Voltar" variant="outline-dark" onPress={goBackToList} />
        </View>
      );
    }

    const progress = (categoryIndex + 1) / categories.length;

    return (
      <>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.progressRow}>
            <Text style={styles.progressText}>
              {categoryIndex + 1} de {categories.length} categorias
            </Text>
            <Text style={styles.conformityText}>
              Conformidade: {conformity === null ? '-' : `${conformity}%`}
            </Text>
          </View>
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
          </View>

          <Text style={styles.categoryName}>{category.name.toUpperCase()}</Text>

          {category.items.map((item, index) => {
            const answer = answers[item.id];

            return (
              <View key={item.id} style={styles.itemCard}>
                <Text style={styles.statement}>
                  {index + 1}. {item.statement}
                </Text>
                <View style={styles.optionsRow}>
                  {OPTIONS.map((option) => {
                    const isSelected = answer?.type === option.type;

                    return (
                      <Pressable
                        key={option.type}
                        accessibilityRole="button"
                        accessibilityState={{ selected: isSelected }}
                        onPress={() => selectType(item.id, option.type)}
                        style={[
                          styles.option,
                          isSelected ? OPTION_SELECTED_STYLE[option.type] : styles.optionIdle,
                        ]}
                      >
                        <Text
                          style={[
                            styles.optionLabel,
                            option.type === 'NON_COMPLIANT' && isSelected && styles.optionLabelOnDanger,
                          ]}
                        >
                          {option.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
                {answer?.type === 'NON_COMPLIANT' ? (
                  <View style={styles.notesBox}>
                    <Text style={styles.notesLabel}>Observações</Text>
                    <TextInput
                      accessibilityLabel={`Observações do item ${index + 1}`}
                      maxLength={255}
                      multiline
                      onChangeText={(text) => changeNotes(item.id, text)}
                      placeholder="Descreva a não conformidade encontrada..."
                      placeholderTextColor={colors.textDarkMuted}
                      style={styles.notesInput}
                      value={answer.notes}
                    />
                  </View>
                ) : null}
              </View>
            );
          })}
          {submitError ? <Text style={styles.errorText}>{submitError}</Text> : null}
        </ScrollView>

        <View style={[styles.footer, { paddingBottom: Math.max(16, insets.bottom + 8) }]}>
          <Button
            label={categoryIndex > 0 ? 'Anterior' : 'Cancelar'}
            variant="outline-dark"
            disabled={submitting}
            onPress={handleCancelOrPrevious}
            style={styles.footerButton}
          />
          <Button
            label={isLastCategory ? 'Finalizar' : 'Próxima categoria'}
            variant="primary"
            disabled={!isCategoryComplete}
            loading={submitting}
            onPress={() => void handleAdvance()}
            style={styles.footerButtonWide}
          />
        </View>
      </>
    );
  };

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      <ChecklistHeader
        companyName={state.status === 'ready' ? state.template.companyName : undefined}
        title="Checklists"
        onBack={goBackToList}
      />
      {renderBody()}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: colors.surface,
    flex: 1,
  },
  centered: {
    alignItems: 'center',
    flex: 1,
    gap: 12,
    justifyContent: 'center',
    paddingHorizontal: 30,
  },
  scrollContent: {
    paddingBottom: 24,
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  progressRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  progressText: {
    color: colors.textDark,
    fontSize: 12,
  },
  conformityText: {
    color: colors.textDark,
    fontSize: 12,
    fontWeight: '600',
  },
  progressTrack: {
    backgroundColor: colors.answerIdle,
    borderRadius: 4,
    height: 8,
    overflow: 'hidden',
  },
  progressFill: {
    backgroundColor: colors.brandLime,
    borderRadius: 4,
    height: 8,
  },
  categoryName: {
    color: colors.brandDeep,
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.8,
    marginBottom: 12,
    marginTop: 24,
  },
  itemCard: {
    backgroundColor: colors.white,
    borderRadius: 8,
    marginBottom: 12,
    padding: 12,
  },
  statement: {
    color: colors.textDark,
    fontSize: 13,
    fontWeight: '500',
    marginBottom: 12,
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
    minHeight: 32,
    paddingHorizontal: 4,
  },
  optionIdle: {
    backgroundColor: colors.answerIdle,
  },
  optionLabel: {
    color: colors.textDark,
    fontSize: 12,
    fontWeight: '500',
  },
  optionLabelOnDanger: {
    color: colors.white,
  },
  notesBox: {
    borderColor: colors.danger,
    borderRadius: 6,
    borderWidth: 1,
    marginTop: 12,
    padding: 10,
  },
  notesLabel: {
    color: colors.danger,
    fontSize: 12,
    fontWeight: '500',
  },
  notesInput: {
    color: colors.textDark,
    fontSize: 12,
    minHeight: 28,
    padding: 0,
    paddingTop: 4,
  },
  footer: {
    backgroundColor: colors.surface,
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  footerButton: {
    flex: 1,
  },
  footerButtonWide: {
    flex: 1.6,
  },
  errorText: {
    color: colors.danger,
    fontSize: 13,
    lineHeight: 18,
    textAlign: 'center',
  },
  emptyText: {
    color: colors.textDarkMuted,
    fontSize: 13,
    textAlign: 'center',
  },
});
