import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BackHandler,
  ScrollView,
  StyleSheet,
  Text,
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
import { colors } from '@/constants/colors';
import { ApiError } from '@/lib/http-client';
import {
  TITLE_MAX_LENGTH,
  todayInSaoPaulo,
  validateScheduledDate,
  validateTitle,
} from '@/lib/training-form';
import { createTraining } from '@/lib/trainings';
import { useKeyboardAwareScroll } from '@/lib/use-keyboard-aware-scroll';

export default function NewTrainingScreen() {
  const router = useRouter();
  const { scrollViewRef, viewportRef, onInputFocus, onScroll, onViewportLayout, bottomPadding } = useKeyboardAwareScroll();
  const { id: companyId, companyName, companyAddress } = useLocalSearchParams<{
    id: string;
    companyName?: string;
    companyAddress?: string;
  }>();

  const today = useMemo(() => todayInSaoPaulo(), []);
  const [title, setTitle] = useState('');
  const [scheduledDate, setScheduledDate] = useState<string | null>(null);
  const [material, setMaterial] = useState<TrainingMaterialValue>(null);
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const titleError = validateTitle(title);
  const dateError = validateScheduledDate(scheduledDate, today);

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

  const handleSubmit = async () => {
    setSubmitted(true);
    if (!companyId || titleError || dateError || !scheduledDate) return;

    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      await createTraining(companyId, {
        title,
        scheduledDate,
        file: material?.kind === 'new' ? material.file : null,
      });
      goToList({ feedback: 'created', feedbackAt: Date.now().toString() });
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError
          ? error.messages.join('\n')
          : 'Não foi possível agendar o treinamento. Tente novamente.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      <AppHeader />
      <SecondaryHeader companyName={companyName} title="Agendar treinamento" onBack={handleBack} />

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

        <Text style={styles.sectionTitle}>INFORMAÇÕES</Text>

        <TextField
          label="Nome"
          required
          variant="light"
          value={title}
          onChangeText={setTitle}
          onFocus={onInputFocus}
          maxLength={TITLE_MAX_LENGTH}
          showLimitReached
          placeholder="Ex: Boas práticas de manipulação"
          error={submitted ? titleError : undefined}
          editable={!isSubmitting}
        />

        <DatePickerField
          label="Data"
          required
          value={scheduledDate}
          onChange={setScheduledDate}
          today={today}
          minDate={today}
          error={submitted ? dateError : undefined}
          disabled={isSubmitting}
        />

        <TrainingMaterialField
          value={material}
          onChange={setMaterial}
          onError={setErrorMessage}
          disabled={isSubmitting}
        />

        <ButtonGroup style={styles.buttonRow}>
          <Button
            label="Cancelar"
            variant="outline-dark"
            onPress={handleBack}
            disabled={isSubmitting}
          />
          <Button
            label="Agendar"
            variant="dark"
            onPress={handleSubmit}
            loading={isSubmitting}
          />
        </ButtonGroup>
        </ScrollView>
      </View>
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
  sectionTitle: {
    color: colors.brandDeep,
    fontSize: 15,
    fontWeight: '600',
    letterSpacing: 0.2,
    marginBottom: 12,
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
  buttonRow: {
    gap: 16,
    marginTop: 8,
  },
});
