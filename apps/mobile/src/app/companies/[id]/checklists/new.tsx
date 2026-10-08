import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { Button } from '@/components/button';
import { ChecklistHeader } from '@/components/checklist-header';
import { CompanyBottomNav } from '@/components/company-bottom-nav';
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
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);

  const [attempt, setAttempt] = useState(0);
  const scrollRef = useRef<ScrollView>(null);

  const currentCompanyName =
    (state.status === 'ready' ? state.template.companyName : null) ??
    companyNameParam ??
    undefined;

  useEffect(() => {
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  }, [categoryIndex]);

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
    router.replace({
      pathname: `/companies/${companyId}/checklist-categories` as any,
      params: currentCompanyName ? { companyName: currentCompanyName } : {},
    } as any);
  }, [router, companyId, currentCompanyName]);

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
          photo: answer.photo,
        })),
      );
      router.replace({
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
          ref={scrollRef}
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
                    <View style={styles.notesContent}>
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

          <View style={styles.footer}>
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
        </ScrollView>

      </>
    );
  };

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      <ChecklistHeader
        companyName={currentCompanyName}
        title="Checklists"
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
    alignItems: 'center',
    borderColor: colors.danger,
    borderRadius: 6,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
    padding: 10,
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
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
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
