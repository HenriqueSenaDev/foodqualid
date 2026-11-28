import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { AppHeader } from '@/components/app-header';
import { Button, ButtonGroup } from '@/components/button';
import { ChecklistHeader } from '@/components/checklist-header';
import { EmployeeBottomNav } from '@/components/employee-bottom-nav';
import {
  StockLabelFileCard,
  StockLabelPreview,
} from '@/components/stock-label-preview';
import { colors } from '@/constants/colors';
import { ApiError } from '@/lib/http-client';
import {
  createLabelPdf,
  downloadLabelPdf,
  LabelPdf,
  printLabelPdf,
} from '@/lib/label-printer';
import {
  buildLabelDocumentHtml,
  buildLabelFileName,
  clampLabelCopies,
  describeLabelCount,
  MAX_LABEL_COPIES,
  MIN_LABEL_COPIES,
} from '@/lib/stock-label-document';
import {
  createStockLabel,
  getStockLabel,
  missingValidityNotice,
  StockLabel,
  StockLabelOperation,
  toLabelDocumentContent,
} from '@/lib/stock-labels';

type LabelState =
  | { status: 'loading' }
  | { status: 'unavailable'; message: string }
  | { status: 'error'; message: string }
  | { status: 'ready'; label: StockLabel };

function toLoadErrorState(error: unknown): LabelState {
  if (error instanceof ApiError && error.status === 404) {
    return {
      status: 'unavailable',
      message: 'Esta operação não está mais disponível para gerar etiqueta.',
    };
  }
  return {
    status: 'error',
    message:
      error instanceof ApiError
        ? error.message
        : 'Não foi possível carregar a etiqueta.',
  };
}

export default function GenerateLabelsScreen() {
  const router = useRouter();
  const {
    id: companyId,
    operation,
    operationId,
    companyName,
    role,
    returnTo,
    returnToast,
  } = useLocalSearchParams<{
    id: string;
    operation: StockLabelOperation;
    operationId: string;
    companyName?: string;
    role?: string;
    returnTo?: 'stock' | 'labels' | 'back';
    returnToast?: string;
  }>();
  const isEmployee = role === 'EMPLOYEE';
  const [labelState, setLabelState] = useState<LabelState>({
    status: 'loading',
  });
  const [copies, setCopies] = useState(MIN_LABEL_COPIES);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [pdf, setPdf] = useState<LabelPdf | null>(null);
  const [showGenerated, setShowGenerated] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const stockParams = useMemo(
    () => ({
      ...(companyName ? { companyName } : {}),
      ...(isEmployee ? { role: 'EMPLOYEE' } : {}),
    }),
    [companyName, isEmployee],
  );

  const goBack = useCallback(() => {
    if (!companyId) return;
    if (returnTo === 'back' && router.canGoBack()) {
      router.back();
      return;
    }
    router.dismissTo({
      pathname: `/companies/${companyId}/${returnTo === 'labels' ? 'labels' : 'stock'}` as any,
      params: {
        ...stockParams,
        ...(returnToast ? { [returnToast]: Date.now().toString() } : {}),
      },
    } as any);
  }, [companyId, returnTo, returnToast, router, stockParams]);

  useFocusEffect(
    useCallback(() => {
      const subscription = BackHandler.addEventListener(
        'hardwareBackPress',
        () => {
          goBack();
          return true;
        },
      );
      return () => subscription.remove();
    }, [goBack]),
  );

  const loadLabel = useCallback(() => {
    if (!companyId || !operation || !operationId) return;
    getStockLabel(companyId, operation, operationId)
      .then((label) => {
        setLabelState({ status: 'ready', label });
        if (label.copies) setCopies(label.copies);
      })
      .catch((error) => setLabelState(toLoadErrorState(error)));
  }, [companyId, operation, operationId]);

  useEffect(() => {
    loadLabel();
  }, [loadLabel]);

  const label = labelState.status === 'ready' ? labelState.label : null;
  const content = useMemo(
    () => (label ? toLabelDocumentContent(label) : null),
    [label],
  );
  const isGenerated = label?.status === 'GENERATED';
  const fileName = content
    ? buildLabelFileName(content.productName, content.operationDate)
    : '';

  const ensurePdf = useCallback(async () => {
    if (pdf) return pdf;
    if (!content) return null;
    const created = await createLabelPdf(buildLabelDocumentHtml(content, copies));
    setPdf(created);
    return created;
  }, [content, copies, pdf]);

  const handleGenerate = async () => {
    if (!label || !content) return;
    setIsGenerating(true);
    setErrorMessage(null);
    try {
      const generated = await createStockLabel(
        companyId,
        operation,
        operationId,
        copies,
      );
      setLabelState({ status: 'ready', label: generated });
      const created = await createLabelPdf(
        buildLabelDocumentHtml(toLabelDocumentContent(generated), copies),
      );
      setPdf(created);
      setShowGenerated(true);
      await printLabelPdf(created);
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        setErrorMessage(`${error.message}.`);
        getStockLabel(companyId, operation, operationId)
          .then((current) => {
            setLabelState({ status: 'ready', label: current });
            if (current.copies) setCopies(current.copies);
          })
          .catch((reloadError) => setLabelState(toLoadErrorState(reloadError)));
        return;
      }
      setErrorMessage(
        error instanceof ApiError
          ? error.messages.join('\n')
          : error instanceof Error
            ? error.message
            : 'Não foi possível gerar as etiquetas.',
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDownload = async () => {
    setIsDownloading(true);
    setErrorMessage(null);
    try {
      const current = await ensurePdf();
      if (current) await downloadLabelPdf(current, fileName);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'Não foi possível baixar o PDF.',
      );
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      <AppHeader />
      <ChecklistHeader
        companyName={companyName}
        title="Gerar etiquetas"
        onBack={goBack}
      />
      {labelState.status === 'loading' ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.brandDeep} />
          <Text style={styles.mutedText}>Carregando etiqueta...</Text>
        </View>
      ) : labelState.status === 'error' ? (
        <View style={styles.centered}>
          <MaterialCommunityIcons
            name="alert-circle-outline"
            size={48}
            color={colors.danger}
          />
          <Text style={styles.mutedText}>{labelState.message}</Text>
          <Button
            label="Tentar novamente"
            variant="outline-dark"
            onPress={() => {
              setLabelState({ status: 'loading' });
              loadLabel();
            }}
          />
          <Button
            label={returnTo === 'labels' ? 'Voltar às etiquetas' : returnTo === 'back' ? 'Voltar' : 'Voltar ao estoque'}
            variant="outline-dark"
            onPress={goBack}
          />
        </View>
      ) : labelState.status === 'unavailable' ? (
        <View style={styles.centered}>
          <MaterialCommunityIcons
            name="tag-outline"
            size={48}
            color={colors.textDarkMuted}
          />
          <Text style={styles.mutedText}>{labelState.message}</Text>
          <Button
            label={returnTo === 'labels' ? 'Voltar às etiquetas' : returnTo === 'back' ? 'Voltar' : 'Voltar ao estoque'}
            variant="outline-dark"
            onPress={goBack}
          />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          {showGenerated ? (
            <View accessibilityLiveRegion="polite" style={styles.successBanner}>
              <MaterialCommunityIcons
                name="checkbox-marked-outline"
                size={18}
                color={colors.brandDeep}
              />
              <Text style={styles.successText}>
                PDF gerado com {describeLabelCount(copies)}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Fechar aviso"
                hitSlop={8}
                onPress={() => setShowGenerated(false)}
              >
                <MaterialCommunityIcons
                  name="close"
                  size={18}
                  color={colors.brandDeep}
                />
              </Pressable>
            </View>
          ) : null}

          {label && !label.newExpirationDate ? (
            <View style={styles.notice}>
              <MaterialCommunityIcons
                name="information-outline"
                size={18}
                color={colors.brandDeep}
              />
              <Text style={styles.noticeText}>
                {missingValidityNotice(label.source)}
              </Text>
            </View>
          ) : null}

          {isGenerated ? null : (
            <Text style={styles.sectionTitle}>PRÉ-VISUALIZAÇÃO DA ETIQUETA</Text>
          )}
          {content ? <StockLabelPreview content={content} /> : null}

          {isGenerated ? (
            <StockLabelFileCard fileName={fileName} copies={copies} />
          ) : (
            <>
              <Text style={[styles.sectionTitle, styles.copiesTitle]}>
                QUANTIDADE DE ETIQUETAS
              </Text>
              <View style={styles.copiesCard}>
                <View style={styles.stepper}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Diminuir quantidade de etiquetas"
                    disabled={copies <= MIN_LABEL_COPIES || isGenerating}
                    hitSlop={8}
                    onPress={() => setCopies((value) => clampLabelCopies(value - 1))}
                    style={copies <= MIN_LABEL_COPIES && styles.stepDisabled}
                  >
                    <MaterialCommunityIcons
                      name="minus-circle-outline"
                      size={26}
                      color={colors.brandDeep}
                    />
                  </Pressable>
                  <Text accessibilityLiveRegion="polite" style={styles.copies}>
                    {copies}
                  </Text>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Aumentar quantidade de etiquetas"
                    disabled={copies >= MAX_LABEL_COPIES || isGenerating}
                    hitSlop={8}
                    onPress={() => setCopies((value) => clampLabelCopies(value + 1))}
                    style={copies >= MAX_LABEL_COPIES && styles.stepDisabled}
                  >
                    <MaterialCommunityIcons
                      name="plus-circle-outline"
                      size={26}
                      color={colors.brandDeep}
                    />
                  </Pressable>
                </View>
                <Text style={styles.copiesHint}>etiquetas no pdf</Text>
              </View>
            </>
          )}

          {errorMessage ? (
            <View accessibilityRole="alert" style={styles.errorBox}>
              <MaterialCommunityIcons
                name="alert-circle-outline"
                size={20}
                color={colors.danger}
              />
              <Text style={styles.errorText}>{errorMessage}</Text>
            </View>
          ) : null}

          <ButtonGroup style={styles.actions}>
            <Button
              label="Cancelar"
              variant="outline-dark"
              disabled={isGenerating || isDownloading}
              onPress={goBack}
            />
            {isGenerated ? (
              <Button
                label="Baixar PDF"
                variant="dark"
                loading={isDownloading}
                onPress={() => void handleDownload()}
              />
            ) : (
              <Button
                label="Gerar PDF"
                variant="dark"
                loading={isGenerating}
                onPress={() => void handleGenerate()}
              />
            )}
          </ButtonGroup>
        </ScrollView>
      )}
      {isEmployee ? (
        <EmployeeBottomNav
          activeTab="labels"
          companyId={companyId}
          companyName={companyName}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: colors.surface, flex: 1 },
  content: { padding: 20, paddingBottom: 32 },
  centered: {
    alignItems: 'center',
    flex: 1,
    gap: 12,
    justifyContent: 'center',
    paddingBottom: 60,
    paddingHorizontal: 30,
  },
  mutedText: { color: colors.textDarkMuted, fontSize: 13, textAlign: 'center' },
  sectionTitle: {
    color: colors.brandDeep,
    fontSize: 12,
    fontWeight: '500',
    marginBottom: 10,
  },
  successBanner: {
    alignItems: 'center',
    backgroundColor: colors.toastBg,
    borderRadius: 7,
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
    minHeight: 44,
    paddingHorizontal: 14,
  },
  successText: { color: colors.toastText, flex: 1, fontSize: 13 },
  notice: {
    alignItems: 'flex-start',
    backgroundColor: colors.answerNotApplicable,
    borderRadius: 7,
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
    padding: 12,
  },
  noticeText: { color: colors.textDark, flex: 1, fontSize: 13, lineHeight: 18 },
  copiesTitle: { marginTop: 22 },
  copiesCard: {
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: 7,
    elevation: 2,
    flexDirection: 'row',
    justifyContent: 'space-between',
    minHeight: 56,
    paddingHorizontal: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  stepper: { alignItems: 'center', flexDirection: 'row', gap: 14 },
  stepDisabled: { opacity: 0.35 },
  copies: {
    color: colors.brandDeep,
    fontSize: 18,
    fontWeight: '600',
    minWidth: 22,
    textAlign: 'center',
  },
  copiesHint: { color: colors.textDark, fontSize: 11 },
  errorBox: {
    alignItems: 'center',
    backgroundColor: '#FDECEC',
    borderRadius: 8,
    flexDirection: 'row',
    gap: 8,
    marginTop: 16,
    padding: 12,
  },
  errorText: { color: colors.danger, flex: 1, fontSize: 13, lineHeight: 18 },
  actions: { marginTop: 22 },
});
