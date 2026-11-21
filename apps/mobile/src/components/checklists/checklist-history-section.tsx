import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { forwardRef, useCallback, useImperativeHandle, useRef, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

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
    useFocusEffect(useCallback(() => {
      void load();
      return () => { requestId.current += 1; };
    }, [load]));

    return (
      <View>
        <View style={styles.titleRow}>
          <Text style={styles.title}>CHECKLISTS</Text>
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
        ) : state.items.map((checklist) => (
          <View key={checklist.id} style={styles.card}>
            <Text style={styles.cardName}>Checklist operacional da unidade</Text>
            <Text style={styles.cardCount}>
              {formatChecklistDate(checklist.createdAt)} · {checklist.categoriesCount}{' '}
              {checklist.categoriesCount === 1 ? 'categoria' : 'categorias'}
            </Text>
          </View>
        ))}
      </View>
    );
  },
);
