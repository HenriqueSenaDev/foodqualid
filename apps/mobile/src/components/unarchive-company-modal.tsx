import { useState } from 'react';
import { Modal, StyleSheet, Text, View } from 'react-native';

import { colors } from '@/constants/colors';
import { unarchiveCompany } from '@/lib/companies';
import { ApiError } from '@/lib/http-client';

import { Button } from './button';

type UnarchiveCompanyModalProps = {
  visible: boolean;
  companyId: string;
  onCancel: () => void;
  onUnarchived: () => void;
};

export function UnarchiveCompanyModal({
  visible,
  companyId,
  onCancel,
  onUnarchived,
}: UnarchiveCompanyModalProps) {
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleCancel = () => {
    setErrorMessage(null);
    onCancel();
  };

  const handleConfirm = async () => {
    setLoading(true);
    setErrorMessage(null);

    try {
      await unarchiveCompany(companyId);
      onUnarchived();
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError
          ? error.message
          : 'Não foi possível reativar a empresa. Tente novamente.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal animationType="fade" onRequestClose={handleCancel} transparent visible={visible}>
      <View style={styles.overlay}>
        <View style={styles.card}>
          <Text style={styles.title}>Deseja reativar esta empresa?</Text>
          <Text style={styles.description}>
            Ao reativar, a empresa voltará para a listagem principal e o proprietário e os
            funcionários recuperam o acesso ao aplicativo.
          </Text>
          {errorMessage ? <Text style={styles.error}>{errorMessage}</Text> : null}
          <View style={styles.actions}>
            <Button
              label="Cancelar"
              variant="outline-dark"
              disabled={loading}
              onPress={handleCancel}
              style={styles.action}
            />
            <Button
              label="Reativar"
              variant="primary"
              loading={loading}
              onPress={() => void handleConfirm()}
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
  error: {
    color: colors.danger,
    fontSize: 13,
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
