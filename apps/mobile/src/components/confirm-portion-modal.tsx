import { Modal, StyleSheet, Text, View } from 'react-native';

import { colors } from '@/constants/colors';

import { Button, ButtonGroup } from './button';

type ConfirmPortionModalProps = {
  visible: boolean;
  productName: string;
  quantityLabel: string;
  remainingLabel: string;
  loading?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

export function ConfirmPortionModal({
  visible,
  productName,
  quantityLabel,
  remainingLabel,
  loading = false,
  onCancel,
  onConfirm,
}: ConfirmPortionModalProps) {
  return (
    <Modal animationType="fade" onRequestClose={onCancel} transparent visible={visible}>
      <View style={styles.overlay}>
        <View style={styles.card}>
          <Text style={styles.title}>Confirmar porcionamento?</Text>
          <Text style={styles.description}>
            Será criada uma porção de {quantityLabel} de “{productName}”. O lote
            ficará com {remainingLabel} disponíveis.
          </Text>
          <ButtonGroup style={styles.actions}>
            <Button
              label="Cancelar"
              variant="outline-dark"
              disabled={loading}
              onPress={onCancel}
            />
            <Button
              label="Confirmar"
              variant="dark"
              loading={loading}
              onPress={onConfirm}
            />
          </ButtonGroup>
        </View>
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
    maxWidth: 320,
    padding: 16,
    width: '100%',
  },
  title: {
    color: colors.brandDeep,
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
  },
  description: {
    color: colors.textDark,
    fontSize: 13,
    lineHeight: 18,
    marginTop: 8,
    textAlign: 'center',
  },
  actions: {
    marginTop: 16,
  },
});
