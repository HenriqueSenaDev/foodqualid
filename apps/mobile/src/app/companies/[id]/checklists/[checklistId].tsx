import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { AppHeader } from '@/components/app-header';
import { ChecklistHeader } from '@/components/checklist-header';
import { colors } from '@/constants/colors';
import { ApiError } from '@/lib/http-client';
import {
  ChecklistAnswerType,
  ChecklistDetail,
  formatChecklistDate,
  getChecklist,
} from '@/lib/checklists';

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

export default function OwnerChecklistDetailScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id: companyId, checklistId, companyName } = useLocalSearchParams<{
    id: string;
    checklistId: string;
    companyName?: string;
  }>();
  const [state, setState] = useState<ScreenState>({ status: 'loading' });

  const load = useCallback(async () => {
    if (!companyId || !checklistId) {
      setState({ status: 'error', message: 'Checklist não encontrado.' });
      return;
    }
    setState((current) => current.status === 'ready' ? current : { status: 'loading' });
    try {
      setState({ status: 'ready', checklist: await getChecklist(companyId, checklistId) });
    } catch (error) {
      setState({
        status: 'error',
        message: error instanceof ApiError
          ? error.message
          : 'Não foi possível carregar o checklist. Tente novamente.',
      });
    }
  }, [companyId, checklistId]);

  useFocusEffect(useCallback(() => { void load(); }, [load]));

  const goBack = useCallback(() => {
    router.replace({
      pathname: `/companies/${companyId}/checklists` as any,
      params: { role: 'OWNER', ...(companyName ? { companyName } : {}) },
    } as any);
  }, [companyId, companyName, router]);

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      <AppHeader />
      <ChecklistHeader companyName={companyName || undefined} title="Checklist operacional" onBack={goBack} />

      {state.status === 'loading' ? (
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
        <ScrollView
          contentContainerStyle={[styles.content, { paddingBottom: Math.max(24, insets.bottom + 16) }]}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.infoCard}>
            <Text style={styles.infoLabel}>DATA DE REALIZAÇÃO</Text>
            <Text style={styles.infoValue}>{formatChecklistDate(state.checklist.createdAt)}</Text>
          </View>

          {state.checklist.categories.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.bodyText}>Este checklist não possui categorias respondidas.</Text>
            </View>
          ) : state.checklist.categories.map((category, index) => (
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
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: colors.surface, flex: 1 },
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
});
