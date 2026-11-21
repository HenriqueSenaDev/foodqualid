import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppHeader } from '@/components/app-header';
import { Button } from '@/components/button';
import { ChecklistCategoryDeleteModal } from '@/components/checklist-category-delete-modal';
import { CompanyBottomNav } from '@/components/company-bottom-nav';
import { EmployeeBottomNav } from '@/components/employee-bottom-nav';
import { SecondaryHeader } from '@/components/secondary-header';
import { Toast } from '@/components/toast';
import { UnderConstruction } from '@/components/under-construction';
import { colors } from '@/constants/colors';
import {
  ChecklistCategoryListItem,
  listChecklistCategories,
} from '@/lib/checklist-categories';
import {
  ChecklistHistoryItem,
  formatChecklistDate,
  listChecklists,
} from '@/lib/checklists';
import { ApiError } from '@/lib/http-client';

type ScreenState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | {
    status: 'success';
    companyName: string;
    categories: { items: ChecklistCategoryListItem[]; error: string | null };
    checklists: { items: ChecklistHistoryItem[]; error: string | null };
  };

export default function ChecklistCategoriesScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    id: companyId,
    companyName: companyNameParam,
    address: addressParam,
    companyAddress: companyAddressParam,
    role,
    created,
    checklistCreated,
  } = useLocalSearchParams<{
    id: string;
    companyName?: string;
    address?: string;
    companyAddress?: string;
    role?: string;
    created?: string;
    checklistCreated?: string;
  }>();

  const resolvedAddress = companyAddressParam ?? addressParam;
  const isEmployee = role === 'EMPLOYEE';

  const toastKey = checklistCreated ?? created;
  const toastMessage = checklistCreated
    ? 'Checklist registrado com sucesso'
    : 'Categoria cadastrada com sucesso';

  const [dismissedToast, setDismissedToast] = useState<string | null>(null);
  const isToastVisible = Boolean(toastKey) && toastKey !== dismissedToast;

  const handleDismissToast = useCallback(
    () => setDismissedToast(toastKey ?? null),
    [toastKey],
  );

  const [state, setState] = useState<ScreenState>({ status: 'loading' });
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [categoryToDelete, setCategoryToDelete] = useState<ChecklistCategoryListItem | null>(null);
  const currentCompanyName =
    (state.status === 'success' ? state.companyName : null) ??
    companyNameParam ??
    undefined;

  const fetchData = useCallback(async () => {
    if (isEmployee || !companyId) return;

    // Only set full-screen loading state if no success data is present yet
    setState((prevState) =>
      prevState.status === 'success' ? prevState : { status: 'loading' },
    );

    const [categoriesResult, checklistsResult] = await Promise.allSettled([
      listChecklistCategories(companyId),
      listChecklists(companyId),
    ]);

    if (
      categoriesResult.status === 'rejected' &&
      checklistsResult.status === 'rejected'
    ) {
      const err = categoriesResult.reason;
      const message =
        err instanceof ApiError
          ? err.message
          : 'Não foi possível carregar as informações. Tente novamente.';
      setState({ status: 'error', message });
      return;
    }

    const companyName =
      categoriesResult.status === 'fulfilled'
        ? categoriesResult.value.companyName
        : '';

    const categoriesItems =
      categoriesResult.status === 'fulfilled'
        ? categoriesResult.value.categories
        : [];
    const categoriesError =
      categoriesResult.status === 'rejected'
        ? categoriesResult.reason instanceof ApiError
          ? categoriesResult.reason.message
          : 'Não foi possível carregar as categorias.'
        : null;

    const checklistsItems =
      checklistsResult.status === 'fulfilled'
        ? checklistsResult.value
        : [];
    const checklistsError =
      checklistsResult.status === 'rejected'
        ? checklistsResult.reason instanceof ApiError
          ? checklistsResult.reason.message
          : 'Não foi possível carregar os checklists.'
        : null;

    setState({
      status: 'success',
      companyName,
      categories: { items: categoriesItems, error: categoriesError },
      checklists: { items: checklistsItems, error: checklistsError },
    });
  }, [companyId, isEmployee]);

  const handleRefresh = useCallback(async () => {
    if (!companyId) return;
    setIsRefreshing(true);
    try {
      const [categoriesResult, checklistsResult] = await Promise.allSettled([
        listChecklistCategories(companyId),
        listChecklists(companyId),
      ]);

      setState((prevState) => {
        const prevCompanyName =
          prevState.status === 'success' ? prevState.companyName : '';
        const companyName =
          categoriesResult.status === 'fulfilled'
            ? categoriesResult.value.companyName
            : prevCompanyName;

        const categoriesItems =
          categoriesResult.status === 'fulfilled'
            ? categoriesResult.value.categories
            : prevState.status === 'success'
              ? prevState.categories.items
              : [];
        const categoriesError =
          categoriesResult.status === 'rejected'
            ? categoriesResult.reason instanceof ApiError
              ? categoriesResult.reason.message
              : 'Não foi possível carregar as categorias.'
            : null;

        const checklistsItems =
          checklistsResult.status === 'fulfilled'
            ? checklistsResult.value
            : prevState.status === 'success'
              ? prevState.checklists.items
              : [];
        const checklistsError =
          checklistsResult.status === 'rejected'
            ? checklistsResult.reason instanceof ApiError
              ? checklistsResult.reason.message
              : 'Não foi possível carregar os checklists.'
            : null;

        return {
          status: 'success',
          companyName,
          categories: { items: categoriesItems, error: categoriesError },
          checklists: { items: checklistsItems, error: checklistsError },
        };
      });
    } finally {
      setIsRefreshing(false);
    }
  }, [companyId]);

  const handleOpenCategory = useCallback((category: ChecklistCategoryListItem) => {
    router.push({
      pathname: `/companies/${companyId}/checklist-categories/${category.id}` as any,
      params: currentCompanyName ? { companyName: currentCompanyName } : {},
    } as any);
  }, [companyId, currentCompanyName, router]);

  const handleDeleteCategory = useCallback((category: ChecklistCategoryListItem) => {
    setCategoryToDelete(category);
  }, []);

  const handleCategoryDeleted = useCallback(() => {
    setCategoryToDelete(null);
    void fetchData();
  }, [fetchData]);

  const handleBack = useCallback(() => {
    router.replace(isEmployee
      ? { pathname: '/home', params: { role: 'EMPLOYEE', id: companyId, ...(companyNameParam ? { companyName: companyNameParam } : {}) } }
      : '/consultant-home');
  }, [router, isEmployee, companyId, companyNameParam]);

  useFocusEffect(
    useCallback(() => {
      void fetchData();

      const onBackPress = () => {
        handleBack();
        return true;
      };

      const subscription = BackHandler.addEventListener(
        'hardwareBackPress',
        onBackPress,
      );

      return () => {
        subscription.remove();
      };
    }, [fetchData, handleBack]),
  );

  const renderHeader = () => (
    <View style={styles.headerSection}>
      <View style={styles.titleRow}>
        <Text style={styles.title}>CHECKLISTS</Text>
        <Button
          label="Nova inspeção"
          variant="primary"
          onPress={() =>
            router.push({
              pathname: `/companies/${companyId}/checklists/new` as any,
              params: currentCompanyName
                ? { companyName: currentCompanyName }
                : {},
            } as any)
          }
          icon={<MaterialCommunityIcons name="plus" size={18} color={colors.brandDeep} />}
        />
      </View>
      {state.status === 'success' ? (
        state.checklists.error ? (
          <View style={styles.sectionErrorCard}>
            <MaterialCommunityIcons
              name="alert-circle-outline"
              size={24}
              color={colors.danger}
            />
            <Text style={styles.sectionErrorText}>{state.checklists.error}</Text>
            <Button
              label="Tentar novamente"
              variant="outline-dark"
              onPress={fetchData}
            />
          </View>
        ) : state.checklists.items.length === 0 ? (
          <View style={styles.sectionEmptyContainer}>
            <MaterialCommunityIcons
              name="clipboard-text-outline"
              size={48}
              color={colors.textDarkMuted}
            />
            <Text style={styles.emptyText}>Nenhum checklist registrado.</Text>
          </View>
        ) : (
          state.checklists.items.map((checklist) => (
            <View key={checklist.id} style={styles.card}>
              <Text style={styles.cardName}>Checklist operacional da unidade</Text>
              <Text style={styles.cardCount}>
                {formatChecklistDate(checklist.createdAt)} · {checklist.categoriesCount}{' '}
                {checklist.categoriesCount === 1 ? 'categoria' : 'categorias'}
              </Text>
            </View>
          ))
        )
      ) : null}
      <View style={styles.titleRow}>
        <Text style={styles.title}>CATEGORIAS</Text>
        <Button
          label="Nova categoria"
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
      {state.status === 'success' && state.categories.error ? (
        <View style={styles.sectionErrorCard}>
          <MaterialCommunityIcons
            name="alert-circle-outline"
            size={24}
            color={colors.danger}
          />
          <Text style={styles.sectionErrorText}>{state.categories.error}</Text>
          <Button
            label="Tentar novamente"
            variant="outline-dark"
            onPress={fetchData}
          />
        </View>
      ) : null}
    </View>
  );

  const renderEmpty = () => (
    <View style={styles.emptyContainer}>
      <MaterialCommunityIcons
        name="checkbox-multiple-marked-outline"
        size={48}
        color={colors.textDarkMuted}
      />
      <Text style={styles.emptyText}>Nenhuma categoria cadastrada.</Text>
    </View>
  );

  if (isEmployee) {
    return (
      <View style={styles.screen}>
        <StatusBar style="light" />
        <AppHeader />
        <SecondaryHeader companyName={companyNameParam} title="Checklists" onBack={handleBack} />
        <View style={styles.underConstruction}>
          <UnderConstruction />
        </View>
        <EmployeeBottomNav activeTab="labels" companyId={companyId} companyName={companyNameParam} />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      <AppHeader />
      <SecondaryHeader
        companyName={currentCompanyName}
        title="Checklists"
        onBack={handleBack}
      />

      {state.status === 'loading' ? (
        <View style={styles.centeredContainer}>
          {renderHeader()}
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={colors.brandDeep} />
            <Text style={styles.loadingText}>Carregando checklists e categorias...</Text>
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
              onPress={fetchData}
            />
          </View>
        </View>
      ) : (
        <FlatList
          data={state.categories.error ? [] : state.categories.items}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <View style={[styles.card, styles.categoryCard]}>
              <View style={styles.categoryCardContent}>
                <Text style={styles.cardName}>{item.name}</Text>
                <Text style={[styles.cardCount, styles.categoryCardCount]}>
                  {item.itemsCount} {item.itemsCount === 1 ? 'item' : 'itens'}
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Editar categoria ${item.name}`}
                hitSlop={10}
                onPress={() => handleOpenCategory(item)}
                style={styles.categoryActionButton}
              >
                <MaterialCommunityIcons name="square-edit-outline" size={22} color={colors.brandDeep} />
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Excluir categoria ${item.name}`}
                hitSlop={10}
                onPress={() => handleDeleteCategory(item)}
                style={styles.categoryActionButton}
              >
                <MaterialCommunityIcons name="trash-can-outline" size={22} color={colors.danger} />
              </Pressable>
            </View>
          )}
          ListHeaderComponent={renderHeader}
          ListEmptyComponent={!state.categories.error ? renderEmpty : null}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={handleRefresh}
              tintColor={colors.brandDeep}
              colors={[colors.brandDeep]}
            />
          }
          contentContainerStyle={[
            styles.listContent,
            { paddingBottom: Math.max(16, insets.bottom + 8) },
          ]}
          showsVerticalScrollIndicator={false}
        />
      )}

      {companyId ? isEmployee ? (
        <EmployeeBottomNav activeTab="labels" companyId={companyId} companyName={currentCompanyName} />
      ) : (
        <CompanyBottomNav
          companyId={companyId}
          companyName={currentCompanyName}
          companyAddress={resolvedAddress}
          activeTab="checklists"
        />
      ) : null}

      <Toast
        message={toastMessage}
        visible={isToastVisible}
        onDismiss={handleDismissToast}
        aboveBottomNavigation
      />
      <ChecklistCategoryDeleteModal
        visible={categoryToDelete !== null}
        companyId={companyId}
        category={categoryToDelete}
        onCancel={() => setCategoryToDelete(null)}
        onDeleted={handleCategoryDeleted}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: colors.surface,
    flex: 1,
  },
  underConstruction: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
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
    fontSize: 16,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  listContent: {
    flexGrow: 1,
  },
  card: {
    backgroundColor: colors.white,
    borderColor: '#E8E8E8',
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 6,
    marginHorizontal: 20,
    padding: 16,
  },
  categoryCardContent: {
    flex: 1,
  },
  categoryCard: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 4,
  },
  categoryActionButton: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 40,
    minWidth: 36,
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
  categoryCardCount: {
    marginTop: 2,
  },
  loadingContainer: {
    alignItems: 'center',
    flex: 1,
    gap: 12,
    justifyContent: 'center',
    paddingBottom: 60,
  },
  loadingText: {
    color: colors.textDarkMuted,
    fontSize: 13,
  },
  errorContainer: {
    alignItems: 'center',
    flex: 1,
    gap: 12,
    justifyContent: 'center',
    paddingHorizontal: 30,
    paddingBottom: 60,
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
  sectionEmptyContainer: {
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
    marginHorizontal: 20,
    paddingVertical: 20,
  },
  sectionErrorCard: {
    alignItems: 'center',
    backgroundColor: colors.white,
    borderColor: colors.danger,
    borderRadius: 8,
    borderWidth: 1,
    gap: 10,
    marginBottom: 12,
    marginHorizontal: 20,
    padding: 16,
  },
  sectionErrorText: {
    color: colors.danger,
    fontSize: 13,
    lineHeight: 18,
    textAlign: 'center',
  },
});
