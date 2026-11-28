import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { AppHeader } from '@/components/app-header';
import { Button, ButtonGroup } from '@/components/button';
import { ChecklistHeader } from '@/components/checklist-header';
import { ConfirmPortionModal } from '@/components/confirm-portion-modal';
import { EmployeeBottomNav } from '@/components/employee-bottom-nav';
import { TextField } from '@/components/text-field';
import { colors } from '@/constants/colors';
import { ApiError } from '@/lib/http-client';
import {
  formatDateOnlyShort,
  formatStockQuantity,
  formatTimestampShort,
  parsePortionQuantity,
  remainingAfterPortion,
  validatePortionQuantity,
} from '@/lib/stock-portion-form';
import { createStockPortion } from '@/lib/stock-portions';
import { listStockLots, StockLot } from '@/lib/stock-lots';
import { useKeyboardAwareScroll } from '@/lib/use-keyboard-aware-scroll';

type LotState =
  | { status: 'loading' }
  | { status: 'unavailable'; message: string }
  | { status: 'ready'; lot: StockLot };

const UNAVAILABLE_LOT_MESSAGE =
  'Este lote não está mais disponível para porcionamento.';

function toLotState(lots: StockLot[], lotId: string): LotState {
  const lot = lots.find((item) => item.id === lotId);
  return lot && lot.availableQuantity > 0
    ? { status: 'ready', lot }
    : { status: 'unavailable', message: UNAVAILABLE_LOT_MESSAGE };
}

function toLoadErrorState(error: unknown): LotState {
  return {
    status: 'unavailable',
    message:
      error instanceof ApiError
        ? error.message
        : 'Não foi possível carregar o lote.',
  };
}

export default function PortionStockLotScreen() {
  const router = useRouter();
  const {
    scrollViewRef,
    viewportRef,
    onInputFocus,
    onScroll,
    onViewportLayout,
    bottomPadding,
  } = useKeyboardAwareScroll({ reserveKeyboardOverlap: true });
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
  const portionedOn = useMemo(
    () => formatTimestampShort(new Date().toISOString()),
    [],
  );
  const [lotState, setLotState] = useState<LotState>({ status: 'loading' });
  const [quantity, setQuantity] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isKeyboardVisible, setIsKeyboardVisible] = useState(
    Keyboard.isVisible(),
  );

  useEffect(() => {
    const show = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
      () => setIsKeyboardVisible(true),
    );
    const hide = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide',
      () => setIsKeyboardVisible(false),
    );
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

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

  useFocusEffect(
    useCallback(() => {
      const subscription = BackHandler.addEventListener(
        'hardwareBackPress',
        () => {
          goBack();
          return true;
        },
      );
      return () => subscription.remove();
    }, [goBack]),
  );

  const loadLot = useCallback(
    () =>
      listStockLots(companyId)
        .then((lots) => setLotState(toLotState(lots, lotId)))
        .catch((error) => setLotState(toLoadErrorState(error))),
    [companyId, lotId],
  );

  useEffect(() => {
    if (companyId && lotId) void loadLot();
  }, [companyId, lotId, loadLot]);

  const lot = lotState.status === 'ready' ? lotState.lot : null;
  const unit = lot?.product.unitOfMeasure ?? '';
  const quantityError = lot
    ? validatePortionQuantity(quantity, lot.availableQuantity)
    : undefined;
  const showQuantityError = submitted || quantity.trim().length > 0;
  const parsedQuantity = parsePortionQuantity(quantity);

  const handlePortion = () => {
    setSubmitted(true);
    if (!lot || quantityError) return;
    setErrorMessage(null);
    setIsConfirming(true);
  };

  const handleConfirm = useCallback(async () => {
    if (!companyId || !lot) return;
    setIsSubmitting(true);
    try {
      const portion = await createStockPortion(
        companyId,
        lot.id,
        parsedQuantity,
      );
      setIsConfirming(false);
      router.replace({
        pathname: `/companies/${companyId}/labels/generate` as any,
        params: {
          ...stockParams,
          operation: 'portion',
          operationId: portion.id,
          returnToast: 'portionCreated',
        },
      } as any);
    } catch (error) {
      setIsConfirming(false);
      if (error instanceof ApiError && error.status === 409) {
        setErrorMessage(
          `${error.message}. O saldo do lote foi atualizado, revise a quantidade.`,
        );
        await loadLot();
        return;
      }
      setErrorMessage(
        error instanceof ApiError
          ? error.messages.join('\n')
          : 'Não foi possível porcionar o lote.',
      );
    } finally {
      setIsSubmitting(false);
    }
  }, [companyId, lot, loadLot, parsedQuantity, router, stockParams]);

  const summaryRows = lot
    ? [
        { label: 'Produto', value: lot.product.name },
        { label: 'Entrada', value: formatTimestampShort(lot.enteredAt) },
        {
          label: 'Validade original',
          value: formatDateOnlyShort(lot.originalExpirationDate),
        },
        { label: 'Realizado em', value: portionedOn },
        {
          label: 'Disponível',
          value: formatStockQuantity(lot.availableQuantity, unit),
        },
      ]
    : [];

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <StatusBar style="light" />
      <AppHeader />
      <ChecklistHeader
        companyName={companyName}
        title="Porcionar Lote"
        onBack={goBack}
      />
      {lotState.status === 'loading' ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.brandDeep} />
          <Text style={styles.mutedText}>Carregando lote...</Text>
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
        <View ref={viewportRef} onLayout={onViewportLayout} style={styles.formArea}>
          <ScrollView
            ref={scrollViewRef}
            contentContainerStyle={[styles.content, { paddingBottom: bottomPadding }]}
            keyboardShouldPersistTaps="handled"
            onScroll={onScroll}
            scrollEventThrottle={16}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.summary}>
              {summaryRows.map((row, index) => (
                <View
                  key={row.label}
                  style={[
                    styles.summaryRow,
                    index === summaryRows.length - 1 && styles.lastSummaryRow,
                  ]}
                >
                  <Text style={styles.summaryLabel}>{row.label}</Text>
                  <Text style={styles.summaryValue}>{row.value}</Text>
                </View>
              ))}
            </View>

            {errorMessage ? (
              <View accessibilityRole="alert" style={styles.errorBox}>
                <MaterialCommunityIcons
                  name="alert-circle-outline"
                  size={20}
                  color={colors.danger}
                />
                <Text style={styles.errorText}>{errorMessage}</Text>
              </View>
            ) : null}

            <Text style={styles.sectionTitle}>INFORMAÇÕES</Text>

            <TextField
              label="Quantidade a porcionar"
              required
              variant="light"
              value={quantity}
              onChangeText={setQuantity}
              onFocus={onInputFocus}
              keyboardType="decimal-pad"
              placeholder={`Ex: 3,5 ${unit}`}
              error={showQuantityError ? quantityError : undefined}
              editable={!isSubmitting}
            />

            <ButtonGroup style={styles.actions}>
              <Button
                label="Cancelar"
                variant="outline-dark"
                disabled={isSubmitting}
                onPress={goBack}
              />
              <Button
                label="Porcionar"
                variant="dark"
                loading={isSubmitting}
                onPress={handlePortion}
                style={styles.primaryAction}
              />
            </ButtonGroup>
          </ScrollView>
        </View>
      )}
      {lot ? (
        <ConfirmPortionModal
          visible={isConfirming}
          productName={lot.product.name}
          quantityLabel={formatStockQuantity(parsedQuantity, unit)}
          remainingLabel={formatStockQuantity(
            remainingAfterPortion(lot.availableQuantity, parsedQuantity),
            unit,
          )}
          loading={isSubmitting}
          onCancel={() => setIsConfirming(false)}
          onConfirm={() => void handleConfirm()}
        />
      ) : null}
      {isEmployee && !isKeyboardVisible ? (
        <EmployeeBottomNav
          activeTab="stock"
          companyId={companyId}
          companyName={companyName}
        />
      ) : null}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: colors.surface, flex: 1 },
  formArea: { flex: 1 },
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
  sectionTitle: {
    color: colors.brandDeep,
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 10,
    marginTop: 20,
  },
  actions: { marginTop: 16 },
  primaryAction: { flexGrow: 1.6 },
  errorBox: {
    alignItems: 'center',
    backgroundColor: '#FDECEC',
    borderRadius: 8,
    flexDirection: 'row',
    gap: 8,
    marginTop: 16,
    padding: 12,
  },
  errorText: { color: colors.danger, flex: 1, fontSize: 13, lineHeight: 18 },
});
