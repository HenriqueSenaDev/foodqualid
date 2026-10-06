import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { CompanyHeader } from '@/components/company-header';
import { Spinner } from '@/components/spinner';
import { Toast } from '@/components/toast';
import { colors } from '@/constants/colors';
import {
  ChecklistCategoryListItem,
  listChecklistCategories,
} from '@/lib/checklist-categories';
import { ApiError } from '@/lib/http-client';

type ScreenState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | {
      status: 'success';
      companyName: string;
      categories: ChecklistCategoryListItem[];
    };

export default function ChecklistCategoriesScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id: companyId, created } = useLocalSearchParams<{
    id: string;
    created?: string;
  }>();

  const [dismissedCreated, setDismissedCreated] = useState<string | null>(null);
  const isToastVisible = Boolean(created) && created !== dismissedCreated;

  const handleDismissToast = useCallback(
    () => setDismissedCreated(created ?? null),
    [created],
  );

  const [state, setState] = useState<ScreenState>({ status: 'loading' });

  const fetchCategories = useCallback(async () => {
    if (!companyId) return;

    setState({ status: 'loading' });

    try {
      const response = await listChecklistCategories(companyId);
      setState({
        status: 'success',
        companyName: response.companyName,
        categories: response.categories,
      });
    } catch (error) {
      const message =
        error instanceof ApiError
          ? error.message
          : 'Não foi possível carregar as categorias. Tente novamente.';
      setState({ status: 'error', message });
    }
  }, [companyId]);

  useFocusEffect(
    useCallback(() => {
      void fetchCategories();
    }, [fetchCategories]),
  );

  const currentCompanyName =
    state.status === 'success' ? state.companyName : undefined;

  const renderHeader = () => (
    <View style={styles.headerSection}>
      <View style={styles.titleRow}>
        <Text style={styles.title}>CATEGORIAS</Text>
        <Button
          label="Cadastrar nova categoria"
          variant="primary"
          onPress={() =>
            router.push(
              {
                pathname: `/companies/${companyId}/checklist-categories/create` as any,
                params: currentCompanyName
                  ? { companyName: currentCompanyName }
                  : {},
              } as any,
            )
          }
          icon={
            <MaterialCommunityIcons
              name="plus"
              size={18}
              color={colors.brandDeep}
            />
          }
        />
      </View>
    </View>
  );

  const renderEmpty = () => (
    <View style={styles.emptyContainer}>
      <MaterialCommunityIcons
        name="checkbox-multiple-marked-outline"
        size={48}
        color={colors.textDarkMuted}
      />
      <Text style={styles.emptyText}>Nenhuma categoria cadastrada ainda.</Text>
    </View>
  );

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      <CompanyHeader companyName={currentCompanyName} title="Checklists" />

      {state.status === 'loading' ? (
        <View style={styles.centeredContainer}>
          {renderHeader()}
          <View style={styles.spinnerContainer}>
            <Spinner size="large" />
          </View>
        </View>
      ) : state.status === 'error' ? (
        <View style={styles.centeredContainer}>
          {renderHeader()}
          <View style={styles.errorContainer}>
            <MaterialCommunityIcons
              name="alert-circle-outline"
              size={48}
              color={colors.danger}
            />
            <Text style={styles.errorText}>{state.message}</Text>
            <Button
              label="Tentar novamente"
              variant="outline-dark"
              onPress={fetchCategories}
            />
          </View>
        </View>
      ) : (
        <FlatList
          data={state.categories}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <Text style={styles.cardName}>{item.name}</Text>
              <Text style={styles.cardCount}>
                {item.itemsCount} {item.itemsCount === 1 ? 'item' : 'itens'}
              </Text>
            </View>
          )}
          ListHeaderComponent={renderHeader}
          ListEmptyComponent={renderEmpty}
          contentContainerStyle={[
            styles.listContent,
            { paddingBottom: Math.max(48, insets.bottom + 24) },
          ]}
          showsVerticalScrollIndicator={false}
        />
      )}

      <Toast
        message="Categoria cadastrada com sucesso"
        visible={isToastVisible}
        onDismiss={handleDismissToast}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: colors.surface,
    flex: 1,
  },
  centeredContainer: {
    flex: 1,
  },
  headerSection: {
    paddingBottom: 4,
  },
  titleRow: {
    alignItems: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 16,
  },
  title: {
    color: colors.brandDeep,
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.8,
  },
  listContent: {
    flexGrow: 1,
  },
  card: {
    backgroundColor: colors.white,
    borderColor: '#E8E8E8',
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 12,
    marginHorizontal: 20,
    padding: 16,
  },
  cardName: {
    color: colors.textDark,
    fontSize: 14,
    fontWeight: '600',
  },
  cardCount: {
    color: colors.textDarkMuted,
    fontSize: 12,
    marginTop: 4,
  },
  spinnerContainer: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
  },
  errorContainer: {
    alignItems: 'center',
    flex: 1,
    gap: 12,
    justifyContent: 'center',
    paddingHorizontal: 30,
  },
  errorText: {
    color: colors.danger,
    fontSize: 13,
    lineHeight: 18,
    textAlign: 'center',
  },
  emptyContainer: {
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 30,
    paddingTop: 60,
  },
  emptyText: {
    color: colors.textDarkMuted,
    fontSize: 13,
    textAlign: 'center',
  },
});
