import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useMemo, useState } from 'react';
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
import { StockPortionExitModal } from '@/components/stock-portion-exit-modal';
import { colors } from '@/constants/colors';
import { ApiError } from '@/lib/http-client';
import {
  formatStockQuantity,
  formatTimestampShort,
} from '@/lib/stock-portion-form';
import { getStockPortion, StockPortion } from '@/lib/stock-portions';

type PortionState =
  | { status: 'loading' }
  | { status: 'unavailable'; message: string }
  | { status: 'error'; message: string }
  | { status: 'ready'; portion: StockPortion };

function toLoadErrorState(error: unknown): PortionState {
  if (error instanceof ApiError && error.status === 404) {
    return {
      status: 'unavailable',
      message: 'Esta porção não está mais disponível no estoque.',
    };
  }
  return {
    status: 'error',
    message:
      error instanceof ApiError ? error.message : 'Não foi possível carregar a porção.',
  };
}

export default function StockPortionDetailsScreen() {
  const router = useRouter();
  const {
    id: companyId,
    portionId,
    companyName,
    role,
  } = useLocalSearchParams<{
    id: string;
    portionId: string;
    companyName?: string;
    role?: string;
  }>();
  const isEmployee = role === 'EMPLOYEE';
  const [portionState, setPortionState] = useState<PortionState>({
    status: 'loading',
  });
  const [isExiting, setIsExiting] = useState(false);
  const [isStale, setIsStale] = useState(false);

  const stockParams = useMemo(
    () => ({
      ...(companyName ? { companyName } : {}),
      ...(isEmployee ? { role: 'EMPLOYEE' } : {}),
    }),
    [companyName, isEmployee],
  );

  const goBack = useCallback(() => {
    if (!companyId) return;
    router.dismissTo({
      pathname: `/companies/${companyId}/stock` as any,
      params: stockParams,
    } as any);
  }, [companyId, router, stockParams]);

  const loadPortion = useCallback(
    () =>
      getStockPortion(companyId, portionId)
        .then((portion) => setPortionState({ status: 'ready', portion }))
        .catch((error) => setPortionState(toLoadErrorState(error))),
    [companyId, portionId],
  );

  useFocusEffect(
    useCallback(() => {
      if (companyId && portionId) void loadPortion();
      const subscription = BackHandler.addEventListener(
        'hardwareBackPress',
        () => {
          goBack();
          return true;
        },
      );
      return () => subscription.remove();
    }, [companyId, portionId, loadPortion, goBack]),
  );

  const handleExited = useCallback(() => {
    setIsExiting(false);
    router.dismissTo({
      pathname: `/companies/${companyId}/stock` as any,
      params: { ...stockParams, portionExited: Date.now().toString() },
    } as any);
  }, [companyId, router, stockParams]);

  const handleCloseExit = useCallback(() => {
    setIsExiting(false);
    if (isStale) goBack();
  }, [goBack, isStale]);

  const portion =
    portionState.status === 'ready' ? portionState.portion : null;
  const rows = portion
    ? [
        { label: 'Produto', value: portion.product.name },
        {
          label: 'Quantidade',
          value: formatStockQuantity(
            portion.availableQuantity,
            portion.product.unitOfMeasure,
          ),
        },
        {
          label: 'Origem',
          value: `Lote de ${formatTimestampShort(portion.lot.enteredAt)}`,
        },
        {
          label: 'Porcionado em',
          value: formatTimestampShort(portion.portionedAt),
        },
      ]
    : [];

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      <AppHeader />
      <ChecklistHeader
        companyName={companyName}
        title="Detalhes da porção"
        onBack={goBack}
      />
      {portionState.status === 'loading' ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.brandDeep} />
          <Text style={styles.mutedText}>Carregando porção...</Text>
        </View>
      ) : portionState.status === 'error' ? (
        <View style={styles.centered}>
          <MaterialCommunityIcons
            name="alert-circle-outline"
            size={48}
            color={colors.danger}
          />
          <Text style={styles.mutedText}>{portionState.message}</Text>
          <Button
            label="Tentar novamente"
            variant="outline-dark"
            onPress={() => {
              setPortionState({ status: 'loading' });
              void loadPortion();
            }}
          />
          <Button
            label="Voltar ao estoque"
            variant="outline-dark"
            onPress={goBack}
          />
        </View>
      ) : portionState.status === 'unavailable' ? (
        <View style={styles.centered}>
          <MaterialCommunityIcons
            name="chart-pie"
            size={48}
            color={colors.textDarkMuted}
          />
          <Text style={styles.mutedText}>{portionState.message}</Text>
          <Button label="Voltar ao estoque" variant="outline-dark" onPress={goBack} />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.sectionTitle}>INFORMAÇÕES</Text>
          <View style={styles.summary}>
            {rows.map((row, index) => (
              <View
                key={row.label}
                style={[
                  styles.summaryRow,
                  index === rows.length - 1 && styles.lastSummaryRow,
                ]}
              >
                <Text style={styles.summaryLabel}>{row.label}</Text>
                <Text style={styles.summaryValue}>{row.value}</Text>
              </View>
            ))}
          </View>
          {portion && !portion.labelId ? (
            <View style={styles.notice}>
              <MaterialCommunityIcons
                name="alert-outline"
                size={18}
                color={colors.brandDeep}
              />
              <Text style={styles.noticeText}>
                Esta porção ainda não tem etiqueta.
              </Text>
            </View>
          ) : null}
          <View style={styles.actions}>
            {portion?.labelId ? (
              <Button
                label="Ver etiqueta"
                variant="outline-dark"
                style={styles.action}
                icon={
                  <MaterialCommunityIcons
                    name="tag-outline"
                    size={16}
                    color={colors.brandDeep}
                  />
                }
                onPress={() =>
                  router.push({
                    pathname: `/companies/${companyId}/labels/${portion.labelId}` as any,
                    params: stockParams,
                  } as any)
                }
              />
            ) : (
              <Button
                label="Gerar etiqueta"
                variant="dark"
                style={styles.action}
                icon={
                  <MaterialCommunityIcons
                    name="tag-outline"
                    size={16}
                    color={colors.white}
                  />
                }
                onPress={() =>
                  router.push({
                    pathname: `/companies/${companyId}/labels/generate` as any,
                    params: {
                      ...stockParams,
                      operation: 'portion',
                      operationId: portionId,
                      returnTo: 'back',
                    },
                  } as any)
                }
              />
            )}
            <Button
              label="Saída"
              style={[styles.action, styles.exitAction]}
              icon={
                <MaterialCommunityIcons
                  name="arrow-top-right"
                  size={16}
                  color={colors.brandDeep}
                />
              }
              onPress={() => setIsExiting(true)}
            />
          </View>
        </ScrollView>
      )}
      <StockPortionExitModal
        key={isExiting ? 'open' : 'closed'}
        companyId={companyId}
        portion={isExiting ? portion : null}
        onCancel={handleCloseExit}
        onRegistered={handleExited}
        onStockChanged={() => setIsStale(true)}
      />
      {isEmployee ? (
        <EmployeeBottomNav
          activeTab="stock"
          companyId={companyId}
          companyName={companyName}
        />
      ) : null}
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
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 10,
  },
  summary: {
    backgroundColor: colors.white,
    borderRadius: 7,
    elevation: 2,
    paddingHorizontal: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  summaryRow: {
    alignItems: 'center',
    borderBottomColor: colors.surface,
    borderBottomWidth: 1,
    flexDirection: 'row',
    gap: 12,
    justifyContent: 'space-between',
    minHeight: 43,
    paddingVertical: 8,
  },
  lastSummaryRow: { borderBottomWidth: 0 },
  summaryLabel: { color: colors.textDark, fontSize: 13 },
  summaryValue: {
    color: colors.textDark,
    flexShrink: 1,
    fontSize: 13,
    textAlign: 'right',
  },
  notice: {
    alignItems: 'center',
    backgroundColor: colors.answerNotApplicable,
    borderRadius: 7,
    flexDirection: 'row',
    gap: 8,
    marginTop: 16,
    padding: 12,
  },
  noticeText: { color: colors.textDark, flex: 1, fontSize: 13 },
  actions: { flexDirection: 'row', gap: 14, marginTop: 16 },
  action: { flex: 1 },
  exitAction: { backgroundColor: colors.danger },
});
