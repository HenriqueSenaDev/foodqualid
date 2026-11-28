import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { colors } from '@/constants/colors';
import { ApiError } from '@/lib/http-client';
import {
  formatStockQuantity,
  formatTimestampShort,
} from '@/lib/stock-portion-form';
import { exitStockPortion, StockPortion } from '@/lib/stock-portions';

import { Button, ButtonGroup } from './button';

type StockPortionExitModalProps = {
  companyId: string;
  portion: StockPortion | null;
  onCancel: () => void;
  onRegistered: (portion: StockPortion) => void;
  onStockChanged: () => void;
};

export function StockPortionExitModal({
  companyId,
  portion,
  onCancel,
  onRegistered,
  onStockChanged,
}: StockPortionExitModalProps) {
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [unavailable, setUnavailable] = useState(false);

  const handleCancel = () => {
    if (loading) return;
    onCancel();
  };

  const handleSubmit = async () => {
    if (!portion) return;
    setLoading(true);
    setErrorMessage(null);
    try {
      onRegistered(await exitStockPortion(companyId, portion.id));
    } catch (error) {
      if (
        error instanceof ApiError &&
        (error.status === 409 || error.status === 404)
      ) {
        setUnavailable(true);
        setErrorMessage(`${error.message}. A lista de porções foi atualizada.`);
        onStockChanged();
        return;
      }
      setErrorMessage(
        error instanceof ApiError
          ? error.messages.join('\n')
          : 'Não foi possível registrar a saída da porção.',
      );
    } finally {
      setLoading(false);
    }
  };

  const quantityLabel = portion
    ? formatStockQuantity(portion.availableQuantity, portion.product.unitOfMeasure)
    : '';

  return (
    <Modal
      animationType="fade"
      onRequestClose={handleCancel}
      transparent
      visible={Boolean(portion)}
    >
      <View style={styles.overlay}>
        {portion ? (
          <View style={styles.card}>
            <View style={styles.header}>
              <View style={styles.headerText}>
                <Text style={styles.caption}>
                  {portion.product.name.toUpperCase()} - PORÇÃO{' '}
                  {formatTimestampShort(portion.portionedAt)}
                </Text>
                <Text style={styles.title}>Saída de porção</Text>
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

            <View style={styles.quantity}>
              <Text style={styles.quantityText}>Quantidade da porção</Text>
              <Text style={styles.quantityText}>{quantityLabel}</Text>
            </View>
            <Text style={styles.hint}>
              A porção inteira ({quantityLabel}) sairá do estoque.
            </Text>

            <View style={styles.notice}>
              <MaterialCommunityIcons
                name="information-outline"
                size={18}
                color={colors.brandDeep}
              />
              <Text style={styles.noticeText}>
                A saída registra o consumo pela cozinha e não gera uma etiqueta.
              </Text>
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

            <ButtonGroup style={styles.actions}>
              <Button
                label={unavailable ? 'Fechar' : 'Cancelar'}
                variant="outline-dark"
                disabled={loading}
                onPress={handleCancel}
              />
              {unavailable ? null : (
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
              )}
            </ButtonGroup>
          </View>
        ) : null}
      </View>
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
  quantity: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 7,
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 16,
    minHeight: 44,
    paddingHorizontal: 16,
  },
  quantityText: { color: colors.textDark, fontSize: 14 },
  hint: {
    color: colors.textDark,
    fontSize: 12,
    marginTop: 6,
  },
  notice: {
    alignItems: 'flex-start',
    backgroundColor: colors.answerNotApplicable,
    borderRadius: 7,
    flexDirection: 'row',
    gap: 8,
    marginTop: 14,
    padding: 12,
  },
  noticeText: {
    color: colors.textDark,
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
  },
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
