import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { forwardRef, useCallback, useImperativeHandle, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { ChecklistCategoryDeleteModal } from '@/components/checklist-category-delete-modal';
import { ChecklistSectionHandle } from './checklist-history-section';
import { checklistSectionStyles as styles } from './checklist-section-styles';
import { colors } from '@/constants/colors';
import { ChecklistCategoryListItem, listChecklistCategories } from '@/lib/checklist-categories';
import { ApiError } from '@/lib/http-client';

type Props = {
  companyId: string;
  companyName?: string;
  onCompanyName: (name: string) => void;
};
type State =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; items: ChecklistCategoryListItem[] };

export const ChecklistCategoriesSection = forwardRef<ChecklistSectionHandle, Props>(
  function ChecklistCategoriesSection({ companyId, companyName, onCompanyName }, ref) {
    const router = useRouter();
    const [state, setState] = useState<State>({ status: 'loading' });
    const [categoryToDelete, setCategoryToDelete] = useState<ChecklistCategoryListItem | null>(null);
    const requestId = useRef(0);

    const load = useCallback(async () => {
      const id = ++requestId.current;
      if (!companyId) {
        setState({ status: 'error', message: 'Empresa não encontrada.' });
        return;
      }
      setState({ status: 'loading' });
      try {
        const result = await listChecklistCategories(companyId);
        if (id === requestId.current) {
          onCompanyName(result.companyName);
          setState({ status: 'ready', items: result.categories });
        }
      } catch (error) {
        if (id === requestId.current) {
          setState({ status: 'error', message: error instanceof ApiError ? error.message : 'Não foi possível carregar as categorias.' });
        }
      }
    }, [companyId, onCompanyName]);

    useImperativeHandle(ref, () => ({ refresh: load }), [load]);
    useFocusEffect(useCallback(() => {
      void load();
      return () => { requestId.current += 1; };
    }, [load]));

    const openCategory = (categoryId: string) => router.push({
      pathname: `/companies/${companyId}/checklist-categories/${categoryId}` as any,
      params: companyName ? { companyName } : {},
    } as any);

    return (
      <View>
        <View style={styles.titleRow}>
          <Text style={styles.title}>CATEGORIAS</Text>
          <Button label="Nova categoria" variant="primary" onPress={() => router.push({
            pathname: `/companies/${companyId}/checklist-categories/create` as any,
            params: companyName ? { companyName } : {},
          } as any)} icon={<MaterialCommunityIcons name="plus" size={18} color={colors.brandDeep} />} />
        </View>
        {state.status === 'loading' ? (
          <View style={styles.loading}><ActivityIndicator size="large" color={colors.brandDeep} /><Text style={styles.loadingText}>Carregando categorias...</Text></View>
        ) : state.status === 'error' ? (
          <View style={styles.errorCard}>
            <MaterialCommunityIcons name="alert-circle-outline" size={24} color={colors.danger} />
            <Text style={styles.errorText}>{state.message}</Text>
            <Button label="Tentar novamente" variant="outline-dark" onPress={() => void load()} />
          </View>
        ) : state.items.length === 0 ? (
          <View style={styles.categoryEmpty}>
            <MaterialCommunityIcons name="checkbox-multiple-marked-outline" size={48} color={colors.textDarkMuted} />
            <Text style={styles.emptyText}>Nenhuma categoria cadastrada.</Text>
          </View>
        ) : state.items.map((item) => (
          <View key={item.id} style={[styles.card, localStyles.categoryCard]}>
            <View style={localStyles.categoryCardContent}>
              <Text style={styles.cardName}>{item.name}</Text>
              <Text style={[styles.cardCount, localStyles.categoryCardCount]}>
                {item.itemsCount} {item.itemsCount === 1 ? 'item' : 'itens'}
              </Text>
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel={`Editar categoria ${item.name}`} hitSlop={10} onPress={() => openCategory(item.id)} style={localStyles.categoryActionButton}>
              <MaterialCommunityIcons name="square-edit-outline" size={22} color={colors.brandDeep} />
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel={`Excluir categoria ${item.name}`} hitSlop={10} onPress={() => setCategoryToDelete(item)} style={localStyles.categoryActionButton}>
              <MaterialCommunityIcons name="trash-can-outline" size={22} color={colors.danger} />
            </Pressable>
          </View>
        ))}
        <ChecklistCategoryDeleteModal
          visible={categoryToDelete !== null}
          companyId={companyId}
          category={categoryToDelete}
          onCancel={() => setCategoryToDelete(null)}
          onDeleted={() => { setCategoryToDelete(null); void load(); }}
        />
      </View>
    );
  },
);

const localStyles = StyleSheet.create({
  categoryCardContent: { flex: 1 },
  categoryCard: { alignItems: 'center', flexDirection: 'row', gap: 4 },
  categoryActionButton: { alignItems: 'center', justifyContent: 'center', minHeight: 40, minWidth: 36 },
  categoryCardCount: { marginTop: 2 },
});
