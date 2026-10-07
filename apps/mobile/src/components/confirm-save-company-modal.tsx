import { Modal, StyleSheet, Text, View } from 'react-native';

import { colors } from '@/constants/colors';

import { Button } from './button';

type ConfirmSaveCompanyModalProps = {
  visible: boolean;
  loading?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

export function ConfirmSaveCompanyModal({
  visible,
  loading = false,
  onCancel,
  onConfirm,
}: ConfirmSaveCompanyModalProps) {
  return (
    <Modal animationType="fade" onRequestClose={onCancel} transparent visible={visible}>
      <View style={styles.overlay}>
        <View style={styles.card}>
          <Text style={styles.title}>Salvar alterações?</Text>
          <Text style={styles.description}>
            Tem certeza de que deseja modificar os dados cadastrais desta empresa?
          </Text>
          <View style={styles.actions}>
            <Button
              label="Cancelar"
              variant="outline-dark"
              disabled={loading}
              onPress={onCancel}
              style={styles.action}
            />
            <Button
              label="Salvar"
              variant="dark"
              loading={loading}
              onPress={onConfirm}
              style={styles.action}
            />
          </View>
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
    flexDirection: 'row',
    gap: 8,
    marginTop: 16,
  },
  action: {
    flex: 1,
    minHeight: 32,
    paddingVertical: 6,
  },
});
