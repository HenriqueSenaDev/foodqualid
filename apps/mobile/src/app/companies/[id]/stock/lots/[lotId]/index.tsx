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
import { StockLotExitModal } from '@/components/stock-lot-exit-modal';
import { colors } from '@/constants/colors';
import { ApiError } from '@/lib/http-client';
import { getProductGroupLabel } from '@/lib/products';
import { StockLotExit } from '@/lib/stock-lot-exits';
import { getStockLot, StockLot } from '@/lib/stock-lots';
import {
  formatDateOnlyShort,
  formatStockQuantity,
  formatTimestampShort,
  formatValidityDays,
} from '@/lib/stock-portion-form';

type LotState =
  | { status: 'loading' }
  | { status: 'unavailable'; message: string }
  | { status: 'error'; message: string }
  | { status: 'ready'; lot: StockLot };

function toLoadErrorState(error: unknown): LotState {
  if (error instanceof ApiError && error.status === 404) {
    return {
      status: 'unavailable',
      message: 'Este lote não está mais disponível no estoque.',
    };
  }
  return {
    status: 'error',
    message:
      error instanceof ApiError ? error.message : 'Não foi possível carregar o lote.',
  };
}

export default function StockLotDetailsScreen() {
  const router = useRouter();
  const {
    id: companyId,
    lotId,
    companyName,
    role,
  } = useLocalSearchParams<{
    id: string;
    lotId: string;
    companyName?: string;
    role?: string;
  }>();
  const isEmployee = role === 'EMPLOYEE';
  const [lotState, setLotState] = useState<LotState>({ status: 'loading' });
  const [isExiting, setIsExiting] = useState(false);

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

  const loadLot = useCallback(
    () =>
      getStockLot(companyId, lotId)
        .then((lot) => setLotState({ status: 'ready', lot }))
        .catch((error) => setLotState(toLoadErrorState(error))),
    [companyId, lotId],
  );

  useFocusEffect(
    useCallback(() => {
      if (companyId && lotId) void loadLot();
      const subscription = BackHandler.addEventListener(
        'hardwareBackPress',
        () => {
          goBack();
          return true;
        },
      );
      return () => subscription.remove();
    }, [companyId, lotId, loadLot, goBack]),
  );

  const handleExited = useCallback(
    (exit: StockLotExit) => {
      setIsExiting(false);
      router.replace({
        pathname: `/companies/${companyId}/labels/generate` as any,
        params: {
          ...stockParams,
          operation: 'lot-exit',
          operationId: exit.id,
          returnToast: 'lotExited',
        },
      } as any);
    },
    [companyId, router, stockParams],
  );

  const lot = lotState.status === 'ready' ? lotState.lot : null;
  const unit = lot?.product.unitOfMeasure ?? '';
  const rows = lot
    ? [
        { label: 'Produto', value: lot.product.name },
        { label: 'Grupo', value: getProductGroupLabel(lot.product.group) },
        {
          label: 'Disponível',
          value: formatStockQuantity(lot.availableQuantity, unit),
        },
        { label: 'Entrada', value: formatTimestampShort(lot.enteredAt) },
        {
          label: 'Validade original',
          value: formatDateOnlyShort(lot.originalExpirationDate),
        },
        {
          label: 'Validade após porcionamento',
          value: formatValidityDays(lot.validityAfterPortioningDays),
        },
        {
          label: 'Validade após abertura',
          value: formatValidityDays(lot.validityAfterOpeningDays),
        },
      ]
    : [];

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      <AppHeader />
      <ChecklistHeader
        companyName={companyName}
        title="Detalhes do lote"
        onBack={goBack}
      />
      {lotState.status === 'loading' ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.brandDeep} />
          <Text style={styles.mutedText}>Carregando lote...</Text>
        </View>
      ) : lotState.status === 'error' ? (
        <View style={styles.centered}>
          <MaterialCommunityIcons
            name="alert-circle-outline"
            size={48}
            color={colors.danger}
          />
          <Text style={styles.mutedText}>{lotState.message}</Text>
          <Button
            label="Tentar novamente"
            variant="outline-dark"
            onPress={() => {
              setLotState({ status: 'loading' });
              void loadLot();
            }}
          />
          <Button
            label="Voltar ao estoque"
            variant="outline-dark"
            onPress={goBack}
          />
        </View>
      ) : lotState.status === 'unavailable' ? (
        <View style={styles.centered}>
          <MaterialCommunityIcons
            name="package-variant-closed"
            size={48}
            color={colors.textDarkMuted}
          />
          <Text style={styles.mutedText}>{lotState.message}</Text>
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
          <View style={styles.actions}>
            <Button
              label="Porcionar"
              style={[styles.action, styles.portionAction]}
              icon={
                <MaterialCommunityIcons
                  name="chart-pie"
                  size={16}
                  color={colors.brandDeep}
                />
              }
              onPress={() =>
                router.push({
                  pathname: `/companies/${companyId}/stock/lots/${lotId}/portion` as any,
                  params: stockParams,
                } as any)
              }
            />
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
      <StockLotExitModal
        key={isExiting ? 'open' : 'closed'}
        companyId={companyId}
        lot={isExiting ? lot : null}
        onCancel={() => setIsExiting(false)}
        onRegistered={handleExited}
        onBalanceChanged={() => void loadLot()}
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
  actions: { flexDirection: 'row', gap: 14, marginTop: 16 },
  action: { flex: 1 },
  portionAction: { backgroundColor: colors.answerNotApplicable },
  exitAction: { backgroundColor: colors.danger },
});
