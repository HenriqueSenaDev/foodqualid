import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { AppHeader } from '@/components/app-header';
import { Button, ButtonGroup } from '@/components/button';
import { ChecklistSummary } from '@/components/checklist-summary';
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
import { ApiError } from '@/lib/http-client';
import { getUserFullName } from '@/lib/session';

type Answer = { type: ChecklistAnswerType; notes: string; photo?: ChecklistPhoto };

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
  const [focusedNotesId, setFocusedNotesId] = useState<string | null>(null);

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

    try {
      let result: ImagePicker.ImagePickerResult;

      if (Platform.OS === 'web') {
        result = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ['images'],
          quality: 0.7,
        });
      } else {
        const permission = await ImagePicker.requestCameraPermissionsAsync();

        if (!permission.granted) {
          setPhotoError('Permita o acesso à câmera para anexar a foto.');
          return;
        }

        result = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.7 });
      }

      const asset = result.canceled ? undefined : result.assets[0];

      if (asset) {
        changePhoto(itemId, {
          uri: asset.uri,
          name: asset.fileName ?? `photo-${itemId}.jpg`,
          mimeType: asset.mimeType ?? 'image/jpeg',
          file: asset.file,
        });
      }
    } catch {
      setPhotoError('Não foi possível abrir a câmera. Tente novamente.');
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
                  <View
                    style={[
                      styles.notesBox,
                      focusedNotesId === item.id && styles.notesBoxFocused,
                    ]}
                  >
                    <View style={styles.notesContent}>
                      <Text style={styles.notesLabel}>Observações</Text>
                      <TextInput
                        accessibilityLabel={`Observações do item ${index + 1}`}
                        maxLength={255}
                        multiline
                        onBlur={() => setFocusedNotesId(null)}
                        onChangeText={(text) => changeNotes(item.id, text)}
                        onFocus={() => setFocusedNotesId(item.id)}
                        placeholder="Descreva a não conformidade encontrada..."
                        placeholderTextColor={colors.textDarkMuted}
                        style={styles.notesInput}
                        value={answer.notes}
                      />
                    </View>
                    {answer.photo ? (
                      <View style={styles.photoWrapper}>
                        <Image
                          accessibilityLabel={`Foto do item ${index + 1}`}
                          source={{ uri: answer.photo.uri }}
                          style={styles.photoThumb}
                        />
                        <Pressable
                          accessibilityLabel={`Remover foto do item ${index + 1}`}
                          accessibilityRole="button"
                          hitSlop={8}
                          onPress={() => changePhoto(item.id, undefined)}
                          style={styles.photoRemove}
                        >
                          <MaterialCommunityIcons name="close" size={12} color={colors.white} />
                        </Pressable>
                      </View>
                    ) : (
                      <Pressable
                        accessibilityLabel={`Anexar foto ao item ${index + 1}`}
                        accessibilityRole="button"
                        hitSlop={8}
                        onPress={() => void pickPhoto(item.id)}
                        style={styles.cameraButton}
                      >
                        <MaterialCommunityIcons
                          name="camera-outline"
                          size={26}
                          color={colors.brandDeep}
                        />
                      </Pressable>
                    )}
                  </View>
                ) : null}
              </View>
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
    alignItems: 'center',
    borderColor: colors.danger,
    borderRadius: 6,
    borderWidth: 2,
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
    padding: 10,
  },
  notesBoxFocused: {
    borderColor: '#A8CE4D',
  },
  notesContent: {
    flex: 1,
  },
  cameraButton: {
    alignItems: 'center',
    height: 36,
    justifyContent: 'center',
    width: 36,
  },
  photoWrapper: {
    height: 40,
    width: 40,
  },
  photoThumb: {
    borderRadius: 4,
    height: 40,
    width: 40,
  },
  photoRemove: {
    alignItems: 'center',
    backgroundColor: colors.danger,
    borderRadius: 8,
    height: 16,
    justifyContent: 'center',
    position: 'absolute',
    right: -6,
    top: -6,
    width: 16,
  },
  notesLabel: {
    color: colors.danger,
    fontSize: 14,
    fontWeight: '500',
  },
  notesInput: {
    color: colors.textDark,
    fontSize: 15,
    lineHeight: 21,
    minHeight: 52,
    padding: 0,
    paddingTop: 4,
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
