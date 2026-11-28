import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { forwardRef, useCallback, useImperativeHandle, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { checklistSectionStyles as styles } from './checklist-section-styles';
import { colors } from '@/constants/colors';
import { ChecklistHistoryItem, formatChecklistDate, listChecklists } from '@/lib/checklists';
import { ApiError } from '@/lib/http-client';

export type ChecklistSectionHandle = { refresh: () => Promise<void> };

type Props = { companyId: string; companyName?: string };
type State =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; items: ChecklistHistoryItem[] };

export const ChecklistHistorySection = forwardRef<ChecklistSectionHandle, Props>(
  function ChecklistHistorySection({ companyId, companyName }, ref) {
    const router = useRouter();
    const [state, setState] = useState<State>({ status: 'loading' });
    const requestId = useRef(0);

    const load = useCallback(async () => {
      const id = ++requestId.current;
      if (!companyId) {
        setState({ status: 'error', message: 'Empresa não encontrada.' });
        return;
      }
      setState({ status: 'loading' });
      try {
        const items = await listChecklists(companyId);
        if (id === requestId.current) setState({ status: 'ready', items });
      } catch (error) {
        if (id === requestId.current) {
          setState({ status: 'error', message: error instanceof ApiError ? error.message : 'Não foi possível carregar os checklists.' });
        }
      }
    }, [companyId]);

    useImperativeHandle(ref, () => ({ refresh: load }), [load]);

    const openChecklist = (checklistId: string, mode?: 'edit') => router.push({
      pathname: `/companies/${companyId}/checklists/${checklistId}` as any,
      params: {
        role: 'CONSULTANT',
        ...(mode ? { mode } : {}),
        ...(companyName ? { companyName } : {}),
      },
    } as any);

    useFocusEffect(useCallback(() => {
      void load();
      return () => { requestId.current += 1; };
    }, [load]));

    return (
      <View>
        <View style={styles.titleRow}>
          <Text style={styles.title}>HISTÓRICO</Text>
          <Button label="Nova inspeção" variant="primary" onPress={() => router.push({
            pathname: `/companies/${companyId}/checklists/new` as any,
            params: companyName ? { companyName } : {},
          } as any)} icon={<MaterialCommunityIcons name="plus" size={18} color={colors.brandDeep} />} />
        </View>
        {state.status === 'loading' ? (
          <View style={styles.loading}><ActivityIndicator size="large" color={colors.brandDeep} /><Text style={styles.loadingText}>Carregando checklists...</Text></View>
        ) : state.status === 'error' ? (
          <View style={styles.errorCard}>
            <MaterialCommunityIcons name="alert-circle-outline" size={24} color={colors.danger} />
            <Text style={styles.errorText}>{state.message}</Text>
            <Button label="Tentar novamente" variant="outline-dark" onPress={() => void load()} />
          </View>
        ) : state.items.length === 0 ? (
          <View style={styles.historyEmpty}>
            <MaterialCommunityIcons name="clipboard-text-outline" size={48} color={colors.textDarkMuted} />
            <Text style={styles.emptyText}>Nenhum checklist registrado.</Text>
          </View>
        ) : state.items.map((checklist) => {
          const date = formatChecklistDate(checklist.createdAt);
          return (
            <View key={checklist.id} style={[styles.card, localStyles.card]}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Visualizar checklist de ${date}`}
                onPress={() => openChecklist(checklist.id)}
                style={({ pressed }) => [localStyles.cardContent, pressed && localStyles.pressed]}
              >
                <Text style={styles.cardName}>Checklist operacional da unidade</Text>
                <Text style={styles.cardCount}>
                  {date} · {checklist.categoriesCount}{' '}
                  {checklist.categoriesCount === 1 ? 'categoria' : 'categorias'}
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Editar checklist de ${date}`}
                hitSlop={10}
                onPress={() => openChecklist(checklist.id, 'edit')}
                style={localStyles.actionButton}
              >
                <MaterialCommunityIcons name="square-edit-outline" size={22} color={colors.brandDeep} />
              </Pressable>
            </View>
          );
        })}
      </View>
    );
  },
);

const localStyles = StyleSheet.create({
  card: { alignItems: 'center', flexDirection: 'row', gap: 4 },
  cardContent: { flex: 1 },
  actionButton: { alignItems: 'center', justifyContent: 'center', minHeight: 40, minWidth: 36 },
  pressed: { opacity: 0.75 },
});
