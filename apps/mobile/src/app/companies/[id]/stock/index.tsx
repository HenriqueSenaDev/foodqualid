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
import { ChecklistHeader } from '@/components/checklist-header';
import { CompanyBottomNav } from '@/components/company-bottom-nav';
import { EmployeeBottomNav } from '@/components/employee-bottom-nav';
import { ProductDeleteModal } from '@/components/product-delete-modal';
import { Toast } from '@/components/toast';
import { colors } from '@/constants/colors';
import { getProductGroupLabel, listProducts, Product } from '@/lib/products';
import { ApiError } from '@/lib/http-client';

type ScreenState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'success'; products: Product[] };

export default function StockScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id: companyId, companyName, role, created, updated, deleted } =
    useLocalSearchParams<{
      id: string;
      companyName?: string;
      role?: string;
      created?: string;
      updated?: string;
      deleted?: string;
    }>();
  const isEmployee = role === 'EMPLOYEE';

  const [state, setState] = useState<ScreenState>({ status: 'loading' });
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [productToDelete, setProductToDelete] = useState<Product | null>(null);
  const toastKey = created ?? updated ?? deleted;
  const toastMessage = created
    ? 'Produto cadastrado com sucesso.'
    : updated
      ? 'Produto atualizado com sucesso.'
      : 'Produto excluído com sucesso.';

  const fetchProducts = useCallback(async () => {
    if (!companyId) return;
    setState((previous) =>
      previous.status === 'success' ? previous : { status: 'loading' },
    );

    try {
      setState({ status: 'success', products: await listProducts(companyId) });
    } catch (error) {
      setState((previous) => {
        if (previous.status === 'success') return previous;
        return {
          status: 'error',
          message:
            error instanceof ApiError
              ? error.message
              : 'Não foi possível carregar os produtos. Tente novamente.',
        };
      });
    }
  }, [companyId]);

  const handleRefresh = useCallback(async () => {
    if (!companyId) return;
    setIsRefreshing(true);
    try {
      setState({ status: 'success', products: await listProducts(companyId) });
    } catch {
      // Keep the current list visible when a refresh fails.
    } finally {
      setIsRefreshing(false);
    }
  }, [companyId]);

  const handleBack = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace(isEmployee
      ? { pathname: '/home', params: { role: 'EMPLOYEE', id: companyId, ...(companyName ? { companyName } : {}) } }
      : '/consultant-home');
  }, [router, isEmployee, companyId, companyName]);

  useFocusEffect(
    useCallback(() => {
      void fetchProducts();
      const subscription = BackHandler.addEventListener(
        'hardwareBackPress',
        () => {
          handleBack();
          return true;
        },
      );
      return () => subscription.remove();
    }, [fetchProducts, handleBack]),
  );

  const handleDelete = (product: Product) => {
    setProductToDelete(product);
  };

  const handleProductDeleted = (productId: string) => {
    setState((previous) =>
      previous.status === 'success'
        ? {
            status: 'success',
            products: previous.products.filter((item) => item.id !== productId),
          }
        : previous,
    );
    setProductToDelete(null);
    router.setParams({ deleted: Date.now().toString() });
  };

  const renderHeader = () => (
    <View style={styles.headerSection}>
      <View style={styles.titleRow}>
        <Text style={styles.title}>PRODUTOS</Text>
        <Button
          label="Novo produto"
          onPress={() =>
            router.push({
              pathname: `/companies/${companyId}/stock/products/new` as any,
              params: { ...(companyName ? { companyName } : {}), ...(isEmployee ? { role: 'EMPLOYEE' } : {}) },
            } as any)
          }
          icon={<MaterialCommunityIcons name="plus" size={18} color={colors.brandDeep} />}
        />
      </View>
    </View>
  );

  const renderEmpty = () => (
    <View style={styles.emptyContainer}>
      <MaterialCommunityIcons name="package-variant-closed" size={48} color={colors.textDarkMuted} />
      <Text style={styles.emptyText}>Nenhum produto cadastrado.</Text>
    </View>
  );

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      <AppHeader />
      <ChecklistHeader companyName={companyName} title="Estoque" onBack={handleBack} />

      {state.status === 'loading' ? (
        <View style={styles.centeredContainer}>
          {renderHeader()}
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={colors.brandDeep} />
            <Text style={styles.loadingText}>Carregando produtos...</Text>
          </View>
        </View>
      ) : state.status === 'error' ? (
        <View style={styles.centeredContainer}>
          {renderHeader()}
          <View style={styles.errorContainer}>
            <MaterialCommunityIcons name="alert-circle-outline" size={48} color={colors.danger} />
            <Text style={styles.errorText}>{state.message}</Text>
            <Button label="Tentar novamente" variant="outline-dark" onPress={fetchProducts} />
          </View>
        </View>
      ) : (
        <FlatList
          data={state.products}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={styles.cardContent}>
                <Text style={styles.cardName}>{item.name}</Text>
                <Text style={styles.cardSubtitle}>
                  {getProductGroupLabel(item.group)} · {item.unitOfMeasure}
                </Text>
              </View>
              <View style={styles.actions}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Editar ${item.name}`}
                  onPress={() =>
                    router.push({
                      pathname: `/companies/${companyId}/stock/products/${item.id}/edit` as any,
                      params: { ...(companyName ? { companyName } : {}), ...(isEmployee ? { role: 'EMPLOYEE' } : {}) },
                    } as any)
                  }
                  hitSlop={8}
                  style={({ pressed }) => [styles.actionButton, pressed && styles.pressed]}
                >
                  <MaterialCommunityIcons name="square-edit-outline" size={26} color={colors.brandDeep} />
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Excluir ${item.name}`}
                  onPress={() => handleDelete(item)}
                  hitSlop={8}
                  style={({ pressed }) => [styles.actionButton, pressed && styles.pressed]}
                >
                  <MaterialCommunityIcons name="trash-can-outline" size={26} color={colors.danger} />
                </Pressable>
              </View>
            </View>
          )}
          ListHeaderComponent={renderHeader}
          ListEmptyComponent={renderEmpty}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={handleRefresh}
              tintColor={colors.brandDeep}
              colors={[colors.brandDeep]}
            />
          }
          contentContainerStyle={[styles.listContent, { paddingBottom: Math.max(16, insets.bottom + 8) }]}
          showsVerticalScrollIndicator={false}
        />
      )}

      <ProductDeleteModal
        visible={Boolean(productToDelete)}
        companyId={companyId}
        product={productToDelete}
        onCancel={() => setProductToDelete(null)}
        onDeleted={handleProductDeleted}
      />

      {isEmployee ? (
        <EmployeeBottomNav activeTab="stock" companyId={companyId} companyName={companyName} />
      ) : (
        <CompanyBottomNav companyId={companyId} companyName={companyName} activeTab={null} />
      )}
      <Toast
        message={toastMessage}
        visible={Boolean(toastKey)}
        onDismiss={() => router.setParams({ created: undefined, updated: undefined, deleted: undefined })}
        aboveBottomNavigation
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: colors.surface, flex: 1 },
  centeredContainer: { flex: 1 },
  headerSection: { paddingBottom: 4 },
  titleRow: {
    alignItems: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    justifyContent: 'space-between',
    paddingBottom: 10,
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  title: { color: colors.brandDeep, fontSize: 16, fontWeight: '600', letterSpacing: 0.2 },
  listContent: { flexGrow: 1 },
  card: {
    alignItems: 'center',
    backgroundColor: colors.white,
    borderColor: '#E8E8E8',
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: 'row',
    marginBottom: 12,
    marginHorizontal: 20,
    padding: 16,
  },
  cardContent: { flex: 1 },
  cardName: { color: colors.textDark, fontSize: 14, fontWeight: '600' },
  cardSubtitle: { color: colors.textDarkMuted, fontSize: 12, marginTop: 4 },
  actions: { flexDirection: 'row', gap: 14, marginLeft: 12 },
  actionButton: { borderRadius: 20, padding: 4 },
  pressed: { opacity: 0.55 },
  loadingContainer: { alignItems: 'center', flex: 1, gap: 12, justifyContent: 'center', paddingBottom: 60 },
  loadingText: { color: colors.textDarkMuted, fontSize: 13 },
  errorContainer: { alignItems: 'center', flex: 1, gap: 12, justifyContent: 'center', paddingBottom: 60, paddingHorizontal: 30 },
  errorText: { color: colors.danger, fontSize: 13, lineHeight: 18, textAlign: 'center' },
  emptyContainer: { alignItems: 'center', gap: 8, paddingHorizontal: 30, paddingTop: 60 },
  emptyText: { color: colors.textDarkMuted, fontSize: 13, textAlign: 'center' },
});
