import { colors } from '@/constants/colors';
import { ApiError } from '@/lib/http-client';
import { deleteProduct, Product } from '@/lib/products';
import { useState } from 'react';
import { Modal, StyleSheet, Text, View } from 'react-native';
import { Button, ButtonGroup } from './button';

type ProductDeleteModalProps = {
  visible: boolean;
  companyId: string;
  product: Product | null;
  onCancel: () => void;
  onDeleted: (productId: string) => void;
};

export function ProductDeleteModal({
  visible,
  companyId,
  product,
  onCancel,
  onDeleted,
}: ProductDeleteModalProps) {
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleCancel = () => {
    setErrorMessage(null);
    onCancel();
  };

  const handleConfirm = async () => {
    if (!product) return;

    setLoading(true);
    setErrorMessage(null);

    try {
      await deleteProduct(companyId, product.id);
      onDeleted(product.id);
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError
          ? error.message
          : 'Não foi possível excluir o produto. Tente novamente.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal animationType="fade" onRequestClose={handleCancel} transparent visible={visible}>
      <View style={styles.overlay}>
        <View style={styles.card}>
          <Text style={styles.title}>Deseja excluir este produto?</Text>
          {product ? (
            <Text style={styles.description}>
              O produto “{product.name}” será removido da lista de produtos da empresa.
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
  actions: { marginTop: 16 },
});
