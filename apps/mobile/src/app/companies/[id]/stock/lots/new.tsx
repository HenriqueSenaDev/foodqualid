import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BackHandler,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { AppHeader } from '@/components/app-header';
import { Button } from '@/components/button';
import { ChecklistHeader } from '@/components/checklist-header';
import { DatePickerField } from '@/components/date-picker-field';
import { SelectField } from '@/components/select-field';
import { TextField } from '@/components/text-field';
import { EmployeeBottomNav } from '@/components/employee-bottom-nav';
import { colors } from '@/constants/colors';
import { ApiError } from '@/lib/http-client';
import { listProducts, Product } from '@/lib/products';
import {
  parseStockLotQuantity,
  validateOptionalValidityDays,
  validateStockLotDate,
  validateStockLotQuantity,
} from '@/lib/stock-lot-form';
import { createStockLot } from '@/lib/stock-lots';
import { todayInSaoPaulo } from '@/lib/training-form';
import { useKeyboardAwareScroll } from '@/lib/use-keyboard-aware-scroll';

export default function NewStockLotScreen() {
  const router = useRouter();
  const { scrollViewRef, viewportRef, onInputFocus, onScroll, onViewportLayout, bottomPadding } = useKeyboardAwareScroll({ reserveKeyboardOverlap: true });
  const { id: companyId, companyName, role } = useLocalSearchParams<{
    id: string;
    companyName?: string;
    role?: string;
  }>();
  const isEmployee = role === 'EMPLOYEE';
  const today = useMemo(() => todayInSaoPaulo(), []);
  const [products, setProducts] = useState<Product[]>([]);
  const [productId, setProductId] = useState<string | null>(null);
  const [quantity, setQuantity] = useState('');
  const [expirationDate, setExpirationDate] = useState<string | null>(null);
  const [portioningDays, setPortioningDays] = useState('');
  const [openingDays, setOpeningDays] = useState('');
  const [showPortioningInfo, setShowPortioningInfo] = useState(false);
  const [isKeyboardVisible, setIsKeyboardVisible] = useState(Keyboard.isVisible());
  const [isLoadingProducts, setIsLoadingProducts] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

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

  const goBack = useCallback(() => {
    if (!companyId) return;
    router.replace({
      pathname: `/companies/${companyId}/stock` as any,
      params: {
        ...(companyName ? { companyName } : {}),
        ...(isEmployee ? { role: 'EMPLOYEE' } : {}),
      },
    } as any);
  }, [companyId, companyName, isEmployee, router]);

  useEffect(() => {
    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        goBack();
        return true;
      },
    );
    return () => subscription.remove();
  }, [goBack]);

  useEffect(() => {
    if (!companyId) return;
    void listProducts(companyId)
      .then(setProducts)
      .catch((error) => {
        setErrorMessage(
          error instanceof ApiError
            ? error.message
            : 'Não foi possível carregar os produtos.',
        );
      })
      .finally(() => setIsLoadingProducts(false));
  }, [companyId]);

  const productOptions = products.map((product) => ({
    value: product.id,
    label: `${product.name} · ${product.unitOfMeasure}`,
  }));
  const quantityError = validateStockLotQuantity(quantity);
  const expirationError = validateStockLotDate(expirationDate);
  const portioningError = validateOptionalValidityDays(
    portioningDays,
    'A validade após porcionamento',
  );
  const openingError = validateOptionalValidityDays(
    openingDays,
    'A validade após abertura',
  );

  const handleSubmit = async () => {
    setSubmitted(true);
    if (
      !companyId ||
      !productId ||
      quantityError ||
      expirationError ||
      portioningError ||
      openingError
    ) {
      if (!productId) setErrorMessage('Selecione um produto.');
      return;
    }

    setErrorMessage(null);
    setIsSubmitting(true);
    try {
      await createStockLot(companyId, {
        productId,
        quantity: parseStockLotQuantity(quantity),
        originalExpirationDate: expirationDate!,
        ...(portioningDays.trim()
          ? { validityAfterPortioningDays: Number(portioningDays) }
          : {}),
        ...(openingDays.trim()
          ? { validityAfterOpeningDays: Number(openingDays) }
          : {}),
      });
      router.replace({
        pathname: `/companies/${companyId}/stock` as any,
        params: {
          lotCreated: Date.now().toString(),
          ...(companyName ? { companyName } : {}),
          ...(isEmployee ? { role: 'EMPLOYEE' } : {}),
        },
      } as any);
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError
          ? error.messages.join('\n')
          : 'Não foi possível registrar o lote.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <StatusBar style="light" />
      <AppHeader />
      <ChecklistHeader
        companyName={companyName}
        title="Entrada de lote"
        onBack={goBack}
      />
      <View ref={viewportRef} onLayout={onViewportLayout} style={styles.formArea}>
      <ScrollView
        ref={scrollViewRef}
        contentContainerStyle={[styles.content, { paddingBottom: bottomPadding }]}
        keyboardShouldPersistTaps="handled"
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
      >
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

        <SelectField
          label="Produto"
          required
          value={productId}
          options={productOptions}
          onChange={setProductId}
          placeholder={
            isLoadingProducts
              ? 'Carregando produtos...'
              : 'Selecione um produto'
          }
          error={submitted && !productId ? 'Selecione um produto.' : undefined}
          disabled={isLoadingProducts || isSubmitting}
        />

        <TextField
          label="Quantidade"
          required
          variant="light"
          value={quantity}
          onChangeText={setQuantity}
          onFocus={onInputFocus}
          keyboardType="decimal-pad"
          placeholder="Ex: 12,50"
          error={submitted ? quantityError : undefined}
          editable={!isSubmitting}
        />

        <DatePickerField
          label="Validade do produto (contido na embalagem)"
          required
          value={expirationDate}
          onChange={setExpirationDate}
          today={today}
          minDate={today}
          error={submitted ? expirationError : undefined}
          disabled={isSubmitting}
        />

        <TextField
          label="Tempo válido após porcionamento (dias)"
          variant="light"
          value={portioningDays}
          onChangeText={setPortioningDays}
          onFocus={onInputFocus}
          keyboardType="number-pad"
          placeholder="Opcional"
          error={submitted ? portioningError : undefined}
          editable={!isSubmitting}
          rightAccessory={
            <View style={styles.infoContainer}>
              {showPortioningInfo ? (
                <View style={styles.tooltip} accessibilityRole="text">
                  <Text style={styles.tooltipText}>Válido tanto para resfriamento como para congelamento.</Text>
                  <View style={styles.tooltipArrow} />
                </View>
              ) : null}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Informações sobre validade após porcionamento"
                accessibilityState={{ expanded: showPortioningInfo }}
                accessibilityHint="Válido tanto para resfriamento como para congelamento."
                onPress={() => setShowPortioningInfo((visible) => !visible)}
                hitSlop={8}
              >
                <MaterialCommunityIcons name="information-outline" size={20} color={colors.brandDeep} />
              </Pressable>
            </View>
          }
        />

        <TextField
          label="Tempo válido após aberto (dias)"
          variant="light"
          value={openingDays}
          onChangeText={setOpeningDays}
          onFocus={onInputFocus}
          keyboardType="number-pad"
          placeholder="Opcional"
          error={submitted ? openingError : undefined}
          editable={!isSubmitting}
        />

        <Button
          label="Registrar entrada de produto"
          onPress={handleSubmit}
          loading={isSubmitting}
        />
      </ScrollView>
      </View>
      {isEmployee && !isKeyboardVisible ? <EmployeeBottomNav activeTab="stock" companyId={companyId} companyName={companyName} /> : null}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: colors.surface, flex: 1 },
  formArea: { flex: 1 },
  content: { padding: 20, paddingBottom: 32 },
  sectionTitle: { color: colors.brandDeep, fontSize: 14, fontWeight: '700', marginBottom: 10 },
  infoContainer: { justifyContent: 'center', position: 'relative' },
  tooltip: { backgroundColor: colors.brandDeep, borderRadius: 6, padding: 10, position: 'absolute', right: 30, width: 190, zIndex: 1 },
  tooltipText: { color: colors.white, fontSize: 12, lineHeight: 16 },
  tooltipArrow: { borderBottomColor: 'transparent', borderBottomWidth: 6, borderLeftColor: colors.brandDeep, borderLeftWidth: 7, borderTopColor: 'transparent', borderTopWidth: 6, position: 'absolute', right: -7, top: '50%', marginTop: -6 },
  errorBox: {
    alignItems: 'center',
    backgroundColor: '#FDECEC',
    borderRadius: 8,
    flexDirection: 'row',
    gap: 8,
    padding: 12,
  },
  errorText: { color: colors.danger, flex: 1, fontSize: 13, lineHeight: 18 },
});
