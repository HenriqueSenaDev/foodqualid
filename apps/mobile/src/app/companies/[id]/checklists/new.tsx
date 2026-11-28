import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { AppHeader } from '@/components/app-header';
import { Button, ButtonGroup } from '@/components/button';
import { ChecklistSummary } from '@/components/checklist-summary';
import { ChecklistAnswerField } from '@/components/checklists/checklist-answer-field';
import { CompanyBottomNav } from '@/components/company-bottom-nav';
import { SecondaryHeader } from '@/components/secondary-header';
import { colors } from '@/constants/colors';
import {
  ChecklistAnswerType,
  ChecklistPhoto,
  ChecklistTemplate,
  calculateConformity,
  createChecklist,
  getChecklistTemplate,
} from '@/lib/checklists';
import { pickChecklistPhoto } from '@/lib/checklist-photo';
import { ApiError } from '@/lib/http-client';
import { getUserFullName } from '@/lib/session';

type Answer = { type: ChecklistAnswerType; notes: string; photo?: ChecklistPhoto };

type ScreenState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; template: ChecklistTemplate };

export default function NewChecklistScreen() {
  const router = useRouter();
  const { id: companyId, companyName: companyNameParam } = useLocalSearchParams<{
    id: string;
    companyName?: string;
  }>();

  const [state, setState] = useState<ScreenState>({ status: 'loading' });
  const [categoryIndex, setCategoryIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, Answer>>({});
  const [submitting, setSubmitting] = useState(false);
  const [showSummary, setShowSummary] = useState(false);
  const [inspectionAt, setInspectionAt] = useState<Date | null>(null);
  const [responsibleName, setResponsibleName] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);

  const [attempt, setAttempt] = useState(0);
  const scrollRef = useRef<ScrollView>(null);

  useEffect(() => {
    let active = true;
    void getUserFullName().then((fullName) => {
      if (active) setResponsibleName(fullName);
    });
    return () => { active = false; };
  }, []);

  const currentCompanyName =
    (state.status === 'ready' ? state.template.companyName : null) ??
    companyNameParam ??
    undefined;

  useEffect(() => {
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  }, [categoryIndex, showSummary]);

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

  const goBackToList = useCallback(() => {
    router.dismissTo({
      pathname: `/companies/${companyId}/checklist-categories` as any,
      params: currentCompanyName ? { companyName: currentCompanyName } : {},
    } as any);
  }, [router, companyId, currentCompanyName]);

  useFocusEffect(
    useCallback(() => {
      const subscription = BackHandler.addEventListener(
        'hardwareBackPress',
        () => {
          if (showSummary) {
            setShowSummary(false);
            return true;
          }
          goBackToList();
          return true;
        },
      );

      return () => subscription.remove();
    }, [goBackToList, showSummary]),
  );

  const selectType = (itemId: string, type: ChecklistAnswerType) => {
    setAnswers((current) => ({
      ...current,
      [itemId]:
        type === 'NON_COMPLIANT'
          ? { type, notes: current[itemId]?.notes ?? '', photo: current[itemId]?.photo }
          : { type, notes: '' },
    }));
  };

  const changePhoto = (itemId: string, photo: ChecklistPhoto | undefined) => {
    setAnswers((current) => ({ ...current, [itemId]: { ...current[itemId], photo } }));
  };

  const pickPhoto = async (itemId: string) => {
    setPhotoError(null);

    const result = await pickChecklistPhoto(`photo-${itemId}.jpg`);

    if (result.status === 'picked') {
      changePhoto(itemId, result.photo);
    } else if (result.status === 'error') {
      setPhotoError(result.message);
    }
  };

  const changeNotes = (itemId: string, notes: string) => {
    setAnswers((current) => ({ ...current, [itemId]: { ...current[itemId], notes } }));
  };

  const handleSubmitChecklist = async () => {
    if (!companyId) return;

    setSubmitting(true);
    setSubmitError(null);

    try {
      await createChecklist(
        companyId,
        Object.entries(answers).map(([itemId, answer]) => ({
          itemId,
          type: answer.type,
          notes: answer.notes,
          photo: answer.photo,
        })),
      );
      router.dismissTo({
        pathname: `/companies/${companyId}/checklist-categories` as any,
        params: {
          checklistCreated: Date.now().toString(),
          ...(currentCompanyName ? { companyName: currentCompanyName } : {}),
        },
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

  const handleAdvance = () => {
    if (!isLastCategory) {
      setCategoryIndex((index) => index + 1);
      return;
    }
    setSubmitError(null);
    setInspectionAt(new Date());
    setShowSummary(true);
  };

  const handleCancelOrPrevious = () => {
    if (categoryIndex > 0) {
      setCategoryIndex((index) => index - 1);
      return;
    }

    goBackToList();
  };

  const summaryAnswerTypes = Object.values(answers).map((answer) => answer.type);
  const compliantCount = summaryAnswerTypes.filter((type) => type === 'COMPLIANT').length;
  const nonCompliantCount = summaryAnswerTypes.filter((type) => type === 'NON_COMPLIANT').length;
  const notApplicableCount = summaryAnswerTypes.filter((type) => type === 'NOT_APPLICABLE').length;
  const conformity = calculateConformity(summaryAnswerTypes);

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
          <MaterialCommunityIcons
            name="clipboard-text-outline"
            size={48}
            color={colors.textDarkMuted}
          />
          <Text style={styles.emptyText}>
            Cadastre ao menos uma categoria com itens para iniciar uma inspeção.
          </Text>
          <Button label="Voltar" variant="outline-dark" onPress={goBackToList} />
        </View>
      );
    }

    if (showSummary) {
      return (
        <ChecklistSummary
          inspectionAt={inspectionAt}
          responsibleName={responsibleName}
          compliantCount={compliantCount}
          nonCompliantCount={nonCompliantCount}
          notApplicableCount={notApplicableCount}
          conformity={conformity}
          submitError={submitError}
          submitting={submitting}
          onBack={() => setShowSummary(false)}
          onSave={() => void handleSubmitChecklist()}
        />
      );
    }

    const progress = (categoryIndex + 1) / categories.length;

    return (
      <>
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.progressText}>
            {categoryIndex + 1} de {categories.length}{' '}
            {categories.length === 1 ? 'categoria' : 'categorias'}
          </Text>
          <View
            accessibilityRole="progressbar"
            accessibilityValue={{ min: 0, max: categories.length, now: categoryIndex + 1 }}
            style={styles.progressTrack}
          >
            <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
          </View>

          <Text style={styles.categoryName}>{category.name.toUpperCase()}</Text>

          {category.items.map((item, index) => {
            const answer = answers[item.id];

            return (
              <ChecklistAnswerField
                key={item.id}
                number={index + 1}
                statement={item.statement}
                type={answer?.type}
                notes={answer?.notes ?? ''}
                photo={answer?.photo ? { uri: answer.photo.uri } : null}
                style={styles.itemCard}
                onSelectType={(type) => selectType(item.id, type)}
                onChangeNotes={(text) => changeNotes(item.id, text)}
                onPickPhoto={() => void pickPhoto(item.id)}
                onRemovePhoto={() => changePhoto(item.id, undefined)}
              />
            );
          })}
          {photoError ? <Text style={styles.errorText}>{photoError}</Text> : null}
          {submitError ? <Text style={styles.errorText}>{submitError}</Text> : null}

          <ButtonGroup style={styles.footer}>
            <Button
              label={categoryIndex > 0 ? 'Anterior' : 'Cancelar'}
              variant="outline-dark"
              disabled={submitting}
              onPress={handleCancelOrPrevious}
            />
            <Button
              label={isLastCategory ? 'Finalizar inspeção' : 'Próxima categoria'}
              variant="primary"
              disabled={!isCategoryComplete}
              loading={submitting}
              onPress={() => void handleAdvance()}
            />
          </ButtonGroup>
        </ScrollView>

      </>
    );
  };

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      <AppHeader />
      <SecondaryHeader
        companyName={currentCompanyName}
        title={showSummary ? 'Checklist operacional' : 'Nova Checklist'}
        onBack={goBackToList}
      />
      {renderBody()}
      {companyId ? (
        <CompanyBottomNav
          companyId={companyId}
          companyName={currentCompanyName}
          activeTab="checklists"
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
  progressText: {
    color: colors.textDark,
    fontSize: 12,
    marginBottom: 6,
  },
  progressTrack: {
    backgroundColor: colors.answerIdle,
    borderRadius: 5,
    height: 10,
    overflow: 'hidden',
  },
  progressFill: {
    backgroundColor: colors.brandLime,
    borderRadius: 5,
    height: 10,
  },
  categoryName: {
    color: colors.brandDeep,
    fontSize: 15,
    fontWeight: '600',
    letterSpacing: 0.2,
    marginBottom: 12,
    marginTop: 24,
  },
  itemCard: {
    backgroundColor: colors.white,
    borderRadius: 8,
    marginBottom: 12,
    padding: 12,
  },
  footer: {
    gap: 12,
    marginTop: 8,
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
