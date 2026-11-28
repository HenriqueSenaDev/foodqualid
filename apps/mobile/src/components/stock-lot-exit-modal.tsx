import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { colors } from '@/constants/colors';
import { ApiError } from '@/lib/http-client';
import { createStockLotExit, StockLotExit } from '@/lib/stock-lot-exits';
import { StockLot } from '@/lib/stock-lots';
import {
  formatStockQuantity,
  formatTimestampShort,
  parsePortionQuantity,
  validateLotExitQuantity,
} from '@/lib/stock-portion-form';

import { Button, ButtonGroup } from './button';
import { TextField } from './text-field';

type StockLotExitModalProps = {
  companyId: string;
  lot: StockLot | null;
  onCancel: () => void;
  onRegistered: (exit: StockLotExit) => void;
  onBalanceChanged: () => void;
};

export function StockLotExitModal({
  companyId,
  lot,
  onCancel,
  onRegistered,
  onBalanceChanged,
}: StockLotExitModalProps) {
  const [quantity, setQuantity] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const unit = lot?.product.unitOfMeasure ?? '';
  const quantityError = lot
    ? validateLotExitQuantity(quantity, lot.availableQuantity)
    : undefined;
  const showQuantityError = submitted || quantity.trim().length > 0;

  const handleCancel = () => {
    if (loading) return;
    onCancel();
  };

  const handleSubmit = async () => {
    setSubmitted(true);
    if (!lot || quantityError) return;
    setLoading(true);
    setErrorMessage(null);
    try {
      const exit = await createStockLotExit(
        companyId,
        lot.id,
        parsePortionQuantity(quantity),
      );
      onRegistered(exit);
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        setErrorMessage(
          `${error.message}. O saldo do lote foi atualizado, revise a quantidade.`,
        );
        onBalanceChanged();
        return;
      }
      setErrorMessage(
        error instanceof ApiError
          ? error.messages.join('\n')
          : 'Não foi possível registrar a saída do lote.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      animationType="fade"
      onRequestClose={handleCancel}
      transparent
      visible={Boolean(lot)}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.overlay}
      >
        {lot ? (
          <View style={styles.card}>
            <View style={styles.header}>
              <View style={styles.headerText}>
                <Text style={styles.caption}>
                  {lot.product.name.toUpperCase()} - LOTE{' '}
                  {formatTimestampShort(lot.enteredAt)}
                </Text>
                <Text style={styles.title}>Saída de lote</Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Fechar"
                disabled={loading}
                hitSlop={8}
                onPress={handleCancel}
              >
                <MaterialCommunityIcons
                  name="close"
                  size={24}
                  color={colors.brandDeep}
                />
              </Pressable>
            </View>

            <View style={styles.balance}>
              <Text style={styles.balanceText}>Disponível</Text>
              <Text style={styles.balanceText}>
                {formatStockQuantity(lot.availableQuantity, unit)}
              </Text>
            </View>

            <TextField
              label="Quantidade de saída"
              required
              variant="light"
              value={quantity}
              onChangeText={setQuantity}
              keyboardType="decimal-pad"
              placeholder={`Ex: 2 ${unit}`}
              error={showQuantityError ? quantityError : undefined}
              editable={!loading}
              containerStyle={styles.field}
            />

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

            <ButtonGroup style={styles.actions}>
              <Button
                label="Cancelar"
                variant="outline-dark"
                disabled={loading}
                onPress={handleCancel}
              />
              <Button
                label="Registrar saída"
                variant="dark"
                loading={loading}
                icon={
                  <MaterialCommunityIcons
                    name="arrow-top-right"
                    size={16}
                    color={colors.white}
                  />
                }
                onPress={() => void handleSubmit()}
              />
            </ButtonGroup>
          </View>
        ) : null}
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    flex: 1,
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: 8,
    maxWidth: 360,
    padding: 18,
    width: '100%',
  },
  header: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: 12,
  },
  headerText: { flex: 1 },
  caption: {
    color: colors.brandDeep,
    fontSize: 12,
    fontWeight: '600',
  },
  title: {
    color: colors.brandDeep,
    fontSize: 22,
    fontWeight: '700',
    marginTop: 2,
  },
  balance: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 7,
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 16,
    minHeight: 44,
    paddingHorizontal: 16,
  },
  balanceText: { color: colors.textDark, fontSize: 14 },
  field: { marginTop: 12 },
  errorBox: {
    alignItems: 'center',
    backgroundColor: '#FDECEC',
    borderRadius: 8,
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
    padding: 12,
  },
  errorText: { color: colors.danger, flex: 1, fontSize: 13, lineHeight: 18 },
  actions: { marginTop: 20 },
});
