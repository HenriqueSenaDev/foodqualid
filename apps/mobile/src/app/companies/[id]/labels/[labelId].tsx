import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { AppHeader } from '@/components/app-header';
import { Button } from '@/components/button';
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
} from '@/lib/label-printer';
import {
  buildLabelDocumentHtml,
  buildLabelFileName,
} from '@/lib/stock-label-document';
import {
  getStockLabelById,
  StockLabel,
  toLabelDocumentContent,
} from '@/lib/stock-labels';

type LabelState =
  | { status: 'loading' }
  | { status: 'unavailable'; message: string }
  | { status: 'error'; message: string }
  | { status: 'ready'; label: StockLabel };

function toLoadErrorState(error: unknown): LabelState {
  if (error instanceof ApiError && error.status === 404) {
    return { status: 'unavailable', message: 'Esta etiqueta não foi encontrada.' };
  }
  return {
    status: 'error',
    message:
      error instanceof ApiError
        ? error.message
        : 'Não foi possível carregar a etiqueta.',
  };
}

export default function StockLabelDetailsScreen() {
  const router = useRouter();
  const {
    id: companyId,
    labelId,
    companyName,
  } = useLocalSearchParams<{
    id: string;
    labelId: string;
    companyName?: string;
  }>();
  const [labelState, setLabelState] = useState<LabelState>({
    status: 'loading',
  });
  const [pdf, setPdf] = useState<LabelPdf | null>(null);
  const [isDownloading, setIsDownloading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const goBack = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace({
      pathname: `/companies/${companyId}/labels` as any,
      params: { role: 'EMPLOYEE', ...(companyName ? { companyName } : {}) },
    } as any);
  }, [companyId, companyName, router]);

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
    if (!companyId || !labelId) return;
    getStockLabelById(companyId, labelId)
      .then((label) => setLabelState({ status: 'ready', label }))
      .catch((error) => setLabelState(toLoadErrorState(error)));
  }, [companyId, labelId]);

  useEffect(() => {
    loadLabel();
  }, [loadLabel]);

  const label = labelState.status === 'ready' ? labelState.label : null;
  const content = useMemo(
    () => (label ? toLabelDocumentContent(label) : null),
    [label],
  );
  const copies = label?.copies ?? 1;
  const fileName = content
    ? buildLabelFileName(content.productName, content.operationDate)
    : '';

  const handleDownload = async () => {
    if (!content) return;
    setIsDownloading(true);
    setErrorMessage(null);
    try {
      const current =
        pdf ?? (await createLabelPdf(buildLabelDocumentHtml(content, copies)));
      setPdf(current);
      await downloadLabelPdf(current, fileName);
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
        title="Detalhes da etiqueta"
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
          <Button label="Voltar" variant="outline-dark" onPress={goBack} />
        </View>
      ) : labelState.status === 'unavailable' ? (
        <View style={styles.centered}>
          <MaterialCommunityIcons
            name="tag-outline"
            size={48}
            color={colors.textDarkMuted}
          />
          <Text style={styles.mutedText}>{labelState.message}</Text>
          <Button label="Voltar" variant="outline-dark" onPress={goBack} />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          {content ? <StockLabelPreview content={content} /> : null}
          <StockLabelFileCard fileName={fileName} copies={copies} />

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

          <Button
            label="Baixar PDF novamente"
            variant="dark"
            loading={isDownloading}
            style={styles.downloadButton}
            onPress={() => void handleDownload()}
          />
        </ScrollView>
      )}
      <EmployeeBottomNav
        activeTab="labels"
        companyId={companyId}
        companyName={companyName}
      />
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
  downloadButton: { marginTop: 22 },
});
