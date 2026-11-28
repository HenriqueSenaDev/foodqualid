import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useMemo, useRef, useState } from 'react';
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

import { AppHeader } from '@/components/app-header';
import { Button } from '@/components/button';
import { EmployeeBottomNav } from '@/components/employee-bottom-nav';
import { SecondaryHeader } from '@/components/secondary-header';
import { colors } from '@/constants/colors';
import { ApiError } from '@/lib/http-client';
import { appendUniqueItems } from '@/lib/stock-label-document';
import {
  describeLabelHistory,
  describePendingLabel,
  labelOperationOf,
  listPendingStockLabels,
  listStockLabelHistory,
  StockLabel,
} from '@/lib/stock-labels';

type ListState = {
  items: StockLabel[];
  page: number;
  hasMore: boolean;
};

type ScreenState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; pending: ListState; history: ListState };

const pendingKey = (label: StockLabel) =>
  label.portionId ?? label.lotExitId ?? '';
const historyKey = (label: StockLabel) => label.id ?? '';

function toErrorMessage(error: unknown): string {
  return error instanceof ApiError
    ? error.message
    : 'Não foi possível carregar as etiquetas.';
}

export default function LabelsScreen() {
  const router = useRouter();
  const { id: companyId, companyName } = useLocalSearchParams<{
    id: string;
    companyName?: string;
  }>();
  const [state, setState] = useState<ScreenState>({ status: 'loading' });
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState<'pending' | 'history' | null>(
    null,
  );
  const [loadMoreError, setLoadMoreError] = useState<string | null>(null);
  const loadingMoreRef = useRef(false);

  const params = useMemo(
    () => ({ role: 'EMPLOYEE', ...(companyName ? { companyName } : {}) }),
    [companyName],
  );

  const handleBack = useCallback(() => {
    router.replace({
      pathname: '/home',
      params: { ...params, id: companyId },
    });
  }, [router, companyId, params]);

  const loadFirstPages = useCallback(async () => {
    try {
      const [pending, history] = await Promise.all([
        listPendingStockLabels(companyId),
        listStockLabelHistory(companyId),
      ]);
      setLoadMoreError(null);
      setState({
        status: 'ready',
        pending: {
          items: pending.items,
          page: pending.page,
          hasMore: pending.hasMore,
        },
        history: {
          items: history.items,
          page: history.page,
          hasMore: history.hasMore,
        },
      });
    } catch (error) {
      setState({ status: 'error', message: toErrorMessage(error) });
    }
  }, [companyId]);

  useFocusEffect(
    useCallback(() => {
      if (companyId) void loadFirstPages();
      const subscription = BackHandler.addEventListener(
        'hardwareBackPress',
        () => {
          handleBack();
          return true;
        },
      );
      return () => subscription.remove();
    }, [companyId, loadFirstPages, handleBack]),
  );

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      await loadFirstPages();
    } finally {
      setIsRefreshing(false);
    }
  }, [loadFirstPages]);

  const loadMore = useCallback(
    async (list: 'pending' | 'history') => {
      if (state.status !== 'ready' || loadingMoreRef.current) return;
      const current = state[list];
      if (!current.hasMore) return;
      loadingMoreRef.current = true;
      setLoadingMore(list);
      setLoadMoreError(null);
      try {
        const next =
          list === 'pending'
            ? await listPendingStockLabels(companyId, current.page + 1)
            : await listStockLabelHistory(companyId, current.page + 1);
        setState((previous) =>
          previous.status === 'ready'
            ? {
                ...previous,
                [list]: {
                  items: appendUniqueItems(
                    previous[list].items,
                    next.items,
                    list === 'pending' ? pendingKey : historyKey,
                  ),
                  page: next.page,
                  hasMore: next.hasMore,
                },
              }
            : previous,
        );
      } catch (error) {
        setLoadMoreError(toErrorMessage(error));
      } finally {
        loadingMoreRef.current = false;
        setLoadingMore(null);
      }
    },
    [companyId, state],
  );

  const openGenerate = (label: StockLabel) => {
    router.push({
      pathname: `/companies/${companyId}/labels/generate` as any,
      params: { ...params, ...labelOperationOf(label), returnTo: 'labels' },
    } as any);
  };

  const openDetails = (label: StockLabel) => {
    if (!label.id) return;
    router.push({
      pathname: `/companies/${companyId}/labels/${label.id}` as any,
      params,
    } as any);
  };

  const renderPendingItem = (label: StockLabel) => {
    const text = describePendingLabel(label);
    return (
      <View key={pendingKey(label)} style={[styles.card, styles.pendingCard]}>
        <View style={styles.cardText}>
          <Text style={styles.cardTitle}>{text.title}</Text>
          <Text style={styles.cardMeta}>{text.detail}</Text>
          <Text style={styles.cardMeta}>{text.origin}</Text>
        </View>
        <Button
          label="Gerar etiqueta"
          variant="dark"
          style={styles.generateButton}
          onPress={() => openGenerate(label)}
        />
      </View>
    );
  };

  const renderHistoryItem = ({ item }: { item: StockLabel }) => {
    const text = describeLabelHistory(item);
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Ver etiqueta de ${text.title}`}
        onPress={() => openDetails(item)}
        style={({ pressed }) => [styles.card, pressed && styles.pressed]}
      >
        <View style={styles.cardText}>
          <Text style={styles.cardTitle}>{text.title}</Text>
          <Text style={styles.cardMeta}>{text.detail}</Text>
          <Text style={styles.cardMeta}>{text.validity}</Text>
        </View>
        <MaterialCommunityIcons
          name="eye-outline"
          size={22}
          color={colors.brandDeep}
        />
      </Pressable>
    );
  };

  const renderHeader = () => {
    if (state.status !== 'ready') return null;
    return (
      <View>
        <Text style={styles.sectionTitle}>PENDENTES</Text>
        {state.pending.items.length === 0 ? (
          <Text style={styles.emptyText}>Nenhuma etiqueta pendente.</Text>
        ) : (
          state.pending.items.map(renderPendingItem)
        )}
        {state.pending.hasMore ? (
          <Pressable
            accessibilityRole="button"
            disabled={loadingMore !== null}
            onPress={() => void loadMore('pending')}
            style={styles.moreButton}
          >
            {loadingMore === 'pending' ? (
              <ActivityIndicator color={colors.brandDeep} />
            ) : (
              <Text style={styles.moreText}>Ver mais pendentes</Text>
            )}
          </Pressable>
        ) : null}
        <Text style={[styles.sectionTitle, styles.historyTitle]}>
          HISTÓRICO DE ETIQUETA
        </Text>
        {state.history.items.length === 0 ? (
          <Text style={styles.emptyText}>Nenhuma etiqueta gerada ainda.</Text>
        ) : null}
      </View>
    );
  };

  const renderFooter = () => {
    if (state.status !== 'ready') return null;
    return (
      <View style={styles.footer}>
        {loadMoreError ? (
          <Text accessibilityRole="alert" style={styles.errorText}>
            {loadMoreError}
          </Text>
        ) : null}
        {loadingMore === 'history' ? (
          <ActivityIndicator color={colors.brandDeep} />
        ) : null}
      </View>
    );
  };

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      <AppHeader />
      <SecondaryHeader
        companyName={companyName}
        title="Etiquetas"
        onBack={handleBack}
        showBackButton={false}
      />
      {state.status === 'loading' ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.brandDeep} />
          <Text style={styles.mutedText}>Carregando etiquetas...</Text>
        </View>
      ) : state.status === 'error' ? (
        <View style={styles.centered}>
          <MaterialCommunityIcons
            name="tag-outline"
            size={48}
            color={colors.textDarkMuted}
          />
          <Text style={styles.mutedText}>{state.message}</Text>
          <Button
            label="Tentar novamente"
            variant="outline-dark"
            onPress={() => {
              setState({ status: 'loading' });
              void loadFirstPages();
            }}
          />
        </View>
      ) : (
        <FlatList
          data={state.history.items}
          keyExtractor={historyKey}
          renderItem={renderHistoryItem}
          ListHeaderComponent={renderHeader()}
          ListFooterComponent={renderFooter()}
          contentContainerStyle={styles.content}
          onEndReached={() => void loadMore('history')}
          onEndReachedThreshold={0.4}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={() => void handleRefresh()}
              tintColor={colors.brandDeep}
              colors={[colors.brandDeep]}
            />
          }
          showsVerticalScrollIndicator={false}
        />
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
  sectionTitle: {
    color: colors.brandDeep,
    fontSize: 12,
    fontWeight: '500',
    marginBottom: 10,
  },
  historyTitle: { marginTop: 14 },
  emptyText: { color: colors.textDarkMuted, fontSize: 13, marginBottom: 8 },
  card: {
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: 7,
    elevation: 2,
    flexDirection: 'row',
    gap: 12,
    marginBottom: 10,
    minHeight: 64,
    paddingHorizontal: 14,
    paddingVertical: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  pendingCard: {
    borderLeftColor: colors.answerNotApplicable,
    borderLeftWidth: 4,
  },
  pressed: { opacity: 0.7 },
  cardText: { flex: 1, gap: 2 },
  cardTitle: { color: colors.textDark, fontSize: 14, fontWeight: '500' },
  cardMeta: { color: colors.textDark, fontSize: 12 },
  generateButton: { minHeight: 32, paddingHorizontal: 12, paddingVertical: 6 },
  moreButton: { alignItems: 'center', minHeight: 36, justifyContent: 'center' },
  moreText: {
    color: colors.brandDeep,
    fontSize: 13,
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
  footer: { alignItems: 'center', gap: 8, minHeight: 24 },
  errorText: { color: colors.danger, fontSize: 13, textAlign: 'center' },
});
