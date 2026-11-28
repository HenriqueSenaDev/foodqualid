import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  FlatList,
  Modal,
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
import { StockLotExitModal } from '@/components/stock-lot-exit-modal';
import { StockPortionExitModal } from '@/components/stock-portion-exit-modal';
import { Toast } from '@/components/toast';
import { colors } from '@/constants/colors';
import { ApiError } from '@/lib/http-client';
import { getProductGroupLabel, listProducts, Product, ProductGroup, PRODUCT_GROUPS } from '@/lib/products';
import { todayInSaoPaulo } from '@/lib/training-form';
import { StockLotExit } from '@/lib/stock-lot-exits';
import { listStockLots, StockLot } from '@/lib/stock-lots';
import { describeExpiration, ExpirationTone, formatStockQuantity, formatTimestampShort } from '@/lib/stock-portion-form';
import { listStockPortions, StockPortion } from '@/lib/stock-portions';

type StockTab = 'lots' | 'portions' | 'products';

type ScreenState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'success'; lots: StockLot[]; portions: StockPortion[]; products: Product[] };

const STOCK_TABS: { value: StockTab; label: string }[] = [
  { value: 'lots', label: 'Lotes' },
  { value: 'portions', label: 'Porções' },
  { value: 'products', label: 'Produtos' },
];

const EXPIRATION_COLORS: Record<ExpirationTone, string> = {
  critical: colors.danger,
  warning: '#DB9A15',
  safe: colors.brandDeep,
};

function formatQuantity(quantity: number): string {
  return quantity.toLocaleString('pt-BR', { maximumFractionDigits: 2 });
}

export default function StockScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    id: companyId,
    companyName,
    role,
    created,
    lotCreated,
    portionCreated,
    lotExited,
    portionExited,
    updated,
    deleted,
  } = useLocalSearchParams<{
    id: string;
    companyName?: string;
    role?: string;
    created?: string;
    lotCreated?: string;
    portionCreated?: string;
    lotExited?: string;
    portionExited?: string;
    updated?: string;
    deleted?: string;
  }>();
  const isEmployee = role === 'EMPLOYEE';
  const [activeTab, setActiveTab] = useState<StockTab>(
    isEmployee ? 'lots' : 'products',
  );
  const [state, setState] = useState<ScreenState>({ status: 'loading' });
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [group, setGroup] = useState<ProductGroup | 'ALL'>('ALL');
  const [expirationOrder, setExpirationOrder] = useState<'asc' | 'desc'>('asc');
  const [filterOpen, setFilterOpen] = useState<'group' | 'order' | null>(null);
  const requestId = useRef(0);
  const [productToDelete, setProductToDelete] = useState<Product | null>(null);
  const [lotToExit, setLotToExit] = useState<StockLot | null>(null);
  const [portionToExit, setPortionToExit] = useState<StockPortion | null>(null);
  const toastKey = portionExited ?? lotExited ?? portionCreated ?? lotCreated ?? created ?? updated ?? deleted;
  const toastMessage = portionExited || lotExited
    ? 'Saída registrada com sucesso.'
    : portionCreated
    ? 'Porção criada com sucesso.'
    : lotCreated
    ? 'Lote registrado com sucesso.'
    : created
      ? 'Produto cadastrado com sucesso.'
      : updated
        ? 'Produto atualizado com sucesso.'
        : 'Produto excluído com sucesso.';

  useEffect(() => {
    if (portionCreated) setActiveTab('portions');
  }, [portionCreated]);

  const loadStock = useCallback(async () => {
    const [lots, portions, products] = await Promise.all([
      isEmployee ? listStockLots(companyId, { group: group === 'ALL' ? undefined : group, expirationOrder }) : Promise.resolve<StockLot[]>([]),
      isEmployee ? listStockPortions(companyId) : Promise.resolve<StockPortion[]>([]),
      listProducts(companyId),
    ]);
    return { status: 'success' as const, lots, portions, products };
  }, [companyId, isEmployee, group, expirationOrder]);

  const fetchData = useCallback(async () => {
    if (!companyId) return;
    const currentRequest = ++requestId.current;
    setState({ status: 'loading' });

    try {
      const nextState = await loadStock();
      if (currentRequest === requestId.current) setState(nextState);
    } catch (error) {
      if (currentRequest !== requestId.current) return;
      setState((previous) => {
        if (previous.status === 'success') return previous;
        return {
          status: 'error',
          message:
            error instanceof ApiError
              ? error.message
              : 'Não foi possível carregar o estoque. Tente novamente.',
        };
      });
    }
  }, [companyId, loadStock]);

  const reloadStock = useCallback(async () => {
    if (!companyId) return;
    const currentRequest = ++requestId.current;
    try {
      const nextState = await loadStock();
      if (currentRequest === requestId.current) setState(nextState);
    } catch {}
  }, [companyId, loadStock]);

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      await reloadStock();
    } finally {
      setIsRefreshing(false);
    }
  }, [reloadStock]);

  const lotForExit =
    lotToExit && state.status === 'success'
      ? state.lots.find((lot) => lot.id === lotToExit.id) ?? { ...lotToExit, availableQuantity: 0 }
      : lotToExit;

  const handleLotExited = useCallback((exit: StockLotExit) => {
    setLotToExit(null);
    void reloadStock();
    router.push({
      pathname: `/companies/${companyId}/labels/generate` as any,
      params: {
        ...(companyName ? { companyName } : {}),
        ...(isEmployee ? { role: 'EMPLOYEE' } : {}),
        operation: 'lot-exit',
        operationId: exit.id,
        returnToast: 'lotExited',
      },
    } as any);
  }, [companyId, companyName, isEmployee, reloadStock, router]);

  const handlePortionExited = useCallback(() => {
    setPortionToExit(null);
    router.setParams({ portionExited: Date.now().toString() });
    void reloadStock();
  }, [reloadStock, router]);

  const handleBack = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace(
      isEmployee
        ? {
            pathname: '/home',
            params: {
              role: 'EMPLOYEE',
              id: companyId,
              ...(companyName ? { companyName } : {}),
            },
          }
        : '/consultant-home',
    );
  }, [router, isEmployee, companyId, companyName]);

  useFocusEffect(
    useCallback(() => {
      void fetchData();
      const subscription = BackHandler.addEventListener(
        'hardwareBackPress',
        () => {
          handleBack();
          return true;
        },
      );
      return () => subscription.remove();
    }, [fetchData, handleBack]),
  );

  const handleProductDeleted = (productId: string) => {
    setState((previous) =>
      previous.status === 'success'
        ? {
            ...previous,
            products: previous.products.filter((item) => item.id !== productId),
          }
        : previous,
    );
    setProductToDelete(null);
    router.setParams({ deleted: Date.now().toString() });
  };

  const renderTabs = () => (
    <View style={styles.tabs}>
      {STOCK_TABS.map((tab) => (
        <Pressable
          key={tab.value}
          accessibilityRole="tab"
          accessibilityState={{ selected: activeTab === tab.value }}
          onPress={() => setActiveTab(tab.value)}
          style={[styles.tab, activeTab === tab.value && styles.activeTab]}
        >
          <Text
            style={[styles.tabText, activeTab === tab.value && styles.activeTabText]}
          >
            {tab.label}
          </Text>
        </Pressable>
      ))}
    </View>
  );

  const renderHeader = () => (
    <View style={styles.headerSection}>
      {isEmployee ? renderTabs() : null}
      {activeTab === 'portions' ? null : <Button
        label={activeTab === 'lots' ? 'Registrar entrada de novo lote' : 'Novo produto'}
        style={styles.createButton}
        onPress={() => router.push({
          pathname: activeTab === 'lots'
            ? (`/companies/${companyId}/stock/lots/new` as any)
            : (`/companies/${companyId}/stock/products/new` as any),
          params: { ...(companyName ? { companyName } : {}), ...(isEmployee ? { role: 'EMPLOYEE' } : {}) },
        } as any)}
        icon={<MaterialCommunityIcons name="plus" size={16} color={colors.brandDeep} />}
      />}
      <Text style={[styles.title, activeTab === 'portions' && styles.portionsTitle]}>{activeTab === 'lots' ? 'LOTES' : activeTab === 'portions' ? 'PORÇÕES' : 'PRODUTOS'}</Text>
      {activeTab === 'lots' ? (
        <View style={styles.filters}>
          <Pressable accessibilityRole="button" accessibilityLabel={`Grupo: ${group === 'ALL' ? 'Todos' : getProductGroupLabel(group)}`} onPress={() => setFilterOpen('group')} style={styles.filter}>
            <Text style={styles.filterText}>Grupo: {group === 'ALL' ? 'Todos' : getProductGroupLabel(group)}</Text>
            <MaterialCommunityIcons name="chevron-down" size={17} color={colors.brandDeep} />
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel={`Vencimento: ${expirationOrder === 'asc' ? 'Mais próximo' : 'Mais distante'}`} onPress={() => setFilterOpen('order')} style={styles.filter}>
            <Text style={styles.filterText}>Vencimento: {expirationOrder === 'asc' ? 'Mais próximo' : 'Mais distante'}</Text>
            <MaterialCommunityIcons name="chevron-down" size={17} color={colors.brandDeep} />
          </Pressable>
          {group !== 'ALL' || expirationOrder !== 'asc' ? (
            <Button label="Limpar" onPress={() => { setGroup('ALL'); setExpirationOrder('asc'); }} style={styles.clearFilters} />
          ) : null}
        </View>
      ) : null}
    </View>
  );

  const renderEmpty = () => (
    <View style={styles.emptyContainer}>
      <MaterialCommunityIcons
        name={
          activeTab === 'lots'
            ? 'package-variant-closed'
            : activeTab === 'portions'
              ? 'chart-pie'
              : 'food-apple-outline'
        }
        size={48}
        color={colors.textDarkMuted}
      />
      <Text style={styles.emptyText}>
        {activeTab === 'lots'
          ? group === 'ALL' ? 'Nenhum lote disponível.' : 'Nenhum lote encontrado neste grupo.'
          : activeTab === 'portions'
            ? 'Nenhuma porção disponível.'
            : 'Nenhum produto cadastrado.'}
      </Text>
    </View>
  );

  const stockParams = { ...(companyName ? { companyName } : {}), ...(isEmployee ? { role: 'EMPLOYEE' } : {}) };

  const renderExpiration = (expirationDate: string) => {
    const expiration = describeExpiration(expirationDate, todayInSaoPaulo());
    const color = EXPIRATION_COLORS[expiration.tone];
    return (
      <View style={styles.expirationLink}>
        <Text style={[styles.expiration, { color }]}>{expiration.label}</Text>
        <MaterialCommunityIcons name="chevron-right" size={16} color={color} />
      </View>
    );
  };

  const renderLot = (lot: StockLot) => {
    const entryDate = new Date(lot.enteredAt).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' });
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Ver detalhes do lote de ${lot.product.name}`}
        onPress={() => router.push({ pathname: `/companies/${companyId}/stock/lots/${lot.id}` as any, params: stockParams } as any)}
        style={({ pressed }) => [styles.card, pressed && styles.pressed]}
      >
        <View style={styles.cardContent}>
          <View style={styles.lotHeader}>
            <Text style={[styles.cardName, styles.lotName]}>{lot.product.name}</Text>
            {renderExpiration(lot.originalExpirationDate)}
          </View>
          <Text style={styles.cardSubtitle}>{getProductGroupLabel(lot.product.group)} · {formatQuantity(lot.availableQuantity)} {lot.product.unitOfMeasure}</Text>
          <Text style={[styles.cardMeta, styles.lotEntry]}>Entrada: {entryDate}</Text>
          {lot.availableQuantity > 0 ? (
            <View style={styles.lotActions}>
              <Button
                label="Porcionar"
                style={[styles.lotAction, styles.portionAction]}
                icon={<MaterialCommunityIcons name="chart-pie" size={15} color={colors.brandDeep} />}
                onPress={() => router.push({
                  pathname: `/companies/${companyId}/stock/lots/${lot.id}/portion` as any,
                  params: stockParams,
                } as any)}
              />
              <Button
                label="Saída"
                style={[styles.lotAction, styles.exitAction]}
                icon={<MaterialCommunityIcons name="arrow-top-right" size={15} color={colors.brandDeep} />}
                onPress={() => setLotToExit(lot)}
              />
            </View>
          ) : null}
        </View>
      </Pressable>
    );
  };

  const renderPortion = (portion: StockPortion) => {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Ver detalhes da porção de ${portion.product.name}`}
        onPress={() => router.push({ pathname: `/companies/${companyId}/stock/portions/${portion.id}` as any, params: stockParams } as any)}
        style={({ pressed }) => [styles.card, !portion.labelId && styles.pendingLabelCard, pressed && styles.pressed]}
      >
        <View style={styles.cardContent}>
          <View style={styles.lotHeader}>
            <Text style={[styles.cardName, styles.lotName]}>{portion.product.name} · {formatStockQuantity(portion.availableQuantity, portion.product.unitOfMeasure)}</Text>
            {renderExpiration(portion.lot.originalExpirationDate)}
          </View>
          <View style={styles.portionDates}>
            <Text style={styles.cardMeta}>Origem: lote de {formatTimestampShort(portion.lot.enteredAt)}</Text>
            <Text style={styles.cardMeta}>Porcionado em {formatTimestampShort(portion.portionedAt)}</Text>
          </View>
          <View style={styles.lotActions}>
            {portion.labelId ? (
              <Button
                label="Ver etiqueta"
                variant="outline-dark"
                style={styles.lotAction}
                icon={<MaterialCommunityIcons name="tag-outline" size={15} color={colors.brandDeep} />}
                onPress={() => router.push({ pathname: `/companies/${companyId}/labels/${portion.labelId}` as any, params: stockParams } as any)}
              />
            ) : (
              <Button
                label="Gerar etiqueta"
                variant="dark"
                style={styles.lotAction}
                icon={<MaterialCommunityIcons name="tag-outline" size={15} color={colors.white} />}
                onPress={() => router.push({ pathname: `/companies/${companyId}/labels/generate` as any, params: { ...stockParams, operation: 'portion', operationId: portion.id } } as any)}
              />
            )}
            <Button
              label="Saída"
              style={[styles.lotAction, styles.exitAction]}
              icon={<MaterialCommunityIcons name="arrow-top-right" size={15} color={colors.brandDeep} />}
              onPress={() => setPortionToExit(portion)}
            />
          </View>
        </View>
      </Pressable>
    );
  };

  const renderProduct = (product: Product) => (
    <View style={styles.card}>
      <View style={styles.cardContent}>
        <Text style={styles.cardName}>{product.name}</Text>
        <Text style={styles.cardSubtitle}>
          {getProductGroupLabel(product.group)} · {product.unitOfMeasure}
        </Text>
      </View>
      <View style={styles.actions}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Editar ${product.name}`}
          onPress={() =>
            router.push({
              pathname:
                `/companies/${companyId}/stock/products/${product.id}/edit` as any,
              params: {
                ...(companyName ? { companyName } : {}),
                ...(isEmployee ? { role: 'EMPLOYEE' } : {}),
              },
            } as any)
          }
          hitSlop={8}
          style={({ pressed }) => [
            styles.actionButton,
            pressed && styles.pressed,
          ]}
        >
          <MaterialCommunityIcons
            name="square-edit-outline"
            size={26}
            color={colors.brandDeep}
          />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Excluir ${product.name}`}
          onPress={() => setProductToDelete(product)}
          hitSlop={8}
          style={({ pressed }) => [
            styles.actionButton,
            pressed && styles.pressed,
          ]}
        >
          <MaterialCommunityIcons
            name="trash-can-outline"
            size={26}
            color={colors.danger}
          />
        </Pressable>
      </View>
    </View>
  );

  const data: (StockLot | StockPortion | Product)[] =
    state.status === 'success'
      ? activeTab === 'lots'
        ? [...state.lots]
        : activeTab === 'portions'
          ? [...state.portions]
          : [...state.products]
      : [];

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      <AppHeader />
      <ChecklistHeader
        companyName={companyName}
        title="Estoque"
        onBack={handleBack}
        showBackButton={false}
      />

      {state.status === 'loading' ? (
        <View style={styles.centeredContainer}>
          {renderHeader()}
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={colors.brandDeep} />
            <Text style={styles.loadingText}>Carregando estoque...</Text>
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
        <FlatList<StockLot | StockPortion | Product>
          data={data}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) =>
            activeTab === 'lots'
              ? renderLot(item as StockLot)
              : activeTab === 'portions'
                ? renderPortion(item as StockPortion)
                : renderProduct(item as Product)
          }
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
          contentContainerStyle={[
            styles.listContent,
            { paddingBottom: Math.max(16, insets.bottom + 8) },
          ]}
          showsVerticalScrollIndicator={false}
        />
      )}

      <Modal transparent animationType="fade" visible={filterOpen !== null} onRequestClose={() => setFilterOpen(null)}>
        <Pressable style={styles.overlay} onPress={() => setFilterOpen(null)}>
          <Pressable style={styles.optionsCard} accessibilityViewIsModal onPress={() => undefined}>
            <Text style={styles.optionsTitle}>{filterOpen === 'group' ? 'Grupo' : 'Vencimento'}</Text>
            {(filterOpen === 'group' ? [{ value: 'ALL', label: 'Todos' }, ...PRODUCT_GROUPS] : [{ value: 'asc', label: 'Mais próximo' }, { value: 'desc', label: 'Mais distante' }]).map((option, index, options) => (
              <Pressable key={option.value} accessibilityRole="button" accessibilityState={{ selected: option.value === (filterOpen === 'group' ? group : expirationOrder) }} style={[styles.option, index === options.length - 1 && styles.lastOption]} onPress={() => {
                if (filterOpen === 'group') setGroup(option.value as ProductGroup | 'ALL');
                else setExpirationOrder(option.value as 'asc' | 'desc');
                setFilterOpen(null);
              }}><Text style={styles.optionText}>{option.label}</Text></Pressable>
            ))}
          </Pressable>
        </Pressable>
      </Modal>
      <StockLotExitModal
        key={lotToExit?.id ?? 'lot-exit-closed'}
        companyId={companyId}
        lot={lotForExit}
        onCancel={() => setLotToExit(null)}
        onRegistered={handleLotExited}
        onBalanceChanged={() => void reloadStock()}
      />
      <StockPortionExitModal
        key={portionToExit?.id ?? 'portion-exit-closed'}
        companyId={companyId}
        portion={portionToExit}
        onCancel={() => setPortionToExit(null)}
        onRegistered={handlePortionExited}
        onStockChanged={() => void reloadStock()}
      />
      <ProductDeleteModal
        visible={Boolean(productToDelete)}
        companyId={companyId}
        product={productToDelete}
        onCancel={() => setProductToDelete(null)}
        onDeleted={handleProductDeleted}
      />

      {isEmployee ? (
        <EmployeeBottomNav
          activeTab="stock"
          companyId={companyId}
          companyName={companyName}
        />
      ) : (
        <CompanyBottomNav
          companyId={companyId}
          companyName={companyName}
          activeTab={null}
        />
      )}
      <Toast
        message={toastMessage}
        visible={Boolean(toastKey)}
        onDismiss={() =>
          router.setParams({
            created: undefined,
            lotCreated: undefined,
            portionCreated: undefined,
            lotExited: undefined,
            portionExited: undefined,
            updated: undefined,
            deleted: undefined,
          })
        }
        aboveBottomNavigation
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: colors.surface, flex: 1 },
  centeredContainer: { flex: 1 },
  headerSection: { paddingBottom: 16 },
  tabs: { flexDirection: 'row', gap: 12, marginHorizontal: 20, marginTop: 18 },
  tab: { alignItems: 'center', backgroundColor: colors.tabInactive, borderRadius: 6, flex: 1, justifyContent: 'center', minHeight: 42, paddingVertical: 8 },
  activeTab: { backgroundColor: colors.brandDeep },
  tabText: { color: colors.brandDeep, fontSize: 14, fontWeight: '600' },
  activeTabText: { color: colors.white },
  createButton: { marginHorizontal: 20, marginTop: 26 },
  title: { color: colors.brandDeep, fontSize: 15, fontWeight: '600', marginHorizontal: 20, marginTop: 20 },
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginHorizontal: 20, marginTop: 10 },
  filter: { alignItems: 'center', backgroundColor: colors.white, borderRadius: 6, flexBasis: 145, flexGrow: 1, flexShrink: 0, flexDirection: 'row', maxWidth: '100%', minHeight: 48, paddingHorizontal: 10, paddingVertical: 8 },
  clearFilters: { minHeight: 48 },
  filterText: { color: colors.brandDeep, flex: 1, fontSize: 13 },
  listContent: { flexGrow: 1 },
  card: { backgroundColor: colors.white, borderColor: colors.surface, borderRadius: 7, borderWidth: 1, flexDirection: 'row', marginBottom: 8, marginHorizontal: 20, minHeight: 76, paddingHorizontal: 18, paddingVertical: 13, elevation: 2, shadowColor: '#000', shadowOpacity: 0.1, shadowOffset: { width: 0, height: 4 }, shadowRadius: 2 },
  cardContent: { flex: 1 },
  cardName: { color: colors.textDark, fontSize: 15, fontWeight: '600' },
  cardSubtitle: { color: colors.textDarkMuted, fontSize: 13, marginTop: 4 },
  cardMeta: { color: colors.textDarkMuted, fontSize: 13, flexShrink: 1 },
  lotHeader: { alignItems: 'flex-start', flexDirection: 'row', gap: 8, justifyContent: 'space-between' },
  lotName: { flex: 1 },
  lotEntry: { marginTop: 2 },
  lotActions: { flexDirection: 'row', gap: 12, marginTop: 12 },
  lotAction: { flex: 1, gap: 6, minHeight: 34, paddingHorizontal: 12, paddingVertical: 6 },
  portionAction: { backgroundColor: colors.answerNotApplicable },
  exitAction: { backgroundColor: colors.danger },
  portionDates: { gap: 4, marginTop: 4 },
  pendingLabelCard: { borderLeftColor: colors.answerNotApplicable, borderLeftWidth: 4 },
  portionsTitle: { marginTop: 26 },
  expiration: { fontSize: 13, fontWeight: '500', textAlign: 'right', flexShrink: 1 },
  expirationLink: { alignItems: 'center', flexDirection: 'row', flexShrink: 1 },
  actions: { flexDirection: 'row', gap: 14, marginLeft: 12, alignItems: 'center' },
  actionButton: { borderRadius: 20, padding: 4 },
  pressed: { opacity: 0.55 },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', padding: 24 },
  optionsCard: { backgroundColor: colors.white, borderRadius: 12, padding: 16 },
  optionsTitle: { color: colors.brandDeep, fontSize: 16, fontWeight: '600', marginBottom: 8 },
  option: { borderBottomColor: '#E8E8E8', borderBottomWidth: 1, paddingVertical: 14 },
  lastOption: { borderBottomWidth: 0 },
  optionText: { color: colors.brandDeep, fontSize: 14 },
  loadingContainer: {
    alignItems: 'center',
    flex: 1,
    gap: 12,
    justifyContent: 'center',
    paddingBottom: 60,
  },
  loadingText: { color: colors.textDarkMuted, fontSize: 13 },
  errorContainer: {
    alignItems: 'center',
    flex: 1,
    gap: 12,
    justifyContent: 'center',
    paddingBottom: 60,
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
  emptyText: { color: colors.textDarkMuted, fontSize: 13, textAlign: 'center' },
});
