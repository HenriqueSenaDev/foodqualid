import { useRef, useState } from 'react';
import { Modal, StyleSheet, Text, View } from 'react-native';

import { colors } from '@/constants/colors';
import { ApiError } from '@/lib/http-client';
import { deleteMonthlyReport, MonthlyReportListItem } from '@/lib/monthly-reports';

import { Button, ButtonGroup } from './button';

type DeleteMonthlyReportModalProps = {
  companyId: string;
  /** Relatório a excluir; `null` mantém o modal fechado. */
  report: MonthlyReportListItem | null;
  onCancel: () => void;
  onDeleted: (reportId: string) => void;
};

export function DeleteMonthlyReportModal({
  companyId,
  report,
  onCancel,
  onDeleted,
}: DeleteMonthlyReportModalProps) {
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  // Evita duas requisições num toque duplo antes do botão travar.
  const isDeletingRef = useRef(false);

  const handleCancel = () => {
    if (isDeletingRef.current) return;
    setErrorMessage(null);
    onCancel();
  };

  const handleConfirm = async () => {
    if (!report || isDeletingRef.current) return;

    isDeletingRef.current = true;
    setLoading(true);
    setErrorMessage(null);

    try {
      await deleteMonthlyReport(companyId, report.id);
      onDeleted(report.id);
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError
          ? error.message
          : 'Não foi possível excluir o relatório. Tente novamente.',
      );
    } finally {
      isDeletingRef.current = false;
      setLoading(false);
    }
  };

  return (
    <Modal
      animationType="fade"
      onRequestClose={handleCancel}
      transparent
      visible={report !== null}
    >
      <View style={styles.overlay}>
        <View style={styles.card}>
          <Text style={styles.title}>Deseja excluir este relatório?</Text>
          {report ? (
            <Text style={styles.description}>
              O relatório “{report.name}” e o arquivo PDF serão removidos da lista de
              relatórios da empresa.
            </Text>
          ) : null}
          {errorMessage ? <Text style={styles.error}>{errorMessage}</Text> : null}
          <ButtonGroup style={styles.actions}>
            <Button
              label="Cancelar"
              variant="outline-dark"
              disabled={loading}
              onPress={handleCancel}
            />
            <Button
              label="Excluir"
              variant="danger"
              loading={loading}
              onPress={() => void handleConfirm()}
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
  error: {
    color: colors.danger,
    fontSize: 13,
    marginTop: 8,
    textAlign: 'center',
  },
  actions: {
    marginTop: 16,
  },
});