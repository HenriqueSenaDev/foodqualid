import { AppHeader } from '@/components/app-header';
import { ChecklistHeader } from '@/components/checklist-header';
import { ProductFields } from '@/components/product-fields';
import { colors } from '@/constants/colors';
import { ApiError } from '@/lib/http-client';
import { createProduct, ProductGroup } from '@/lib/products';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { BackHandler, KeyboardAvoidingView, Platform, StyleSheet } from 'react-native';

export default function CreateProductScreen() {
  const router = useRouter();
  const { id: companyId, companyName, role } = useLocalSearchParams<{
    id: string;
    companyName?: string;
    role?: string;
  }>();
  const isEmployee = role === 'EMPLOYEE';
  const [name, setName] = useState('');
  const [group, setGroup] = useState<ProductGroup | null>(null);
  const [unitOfMeasure, setUnitOfMeasure] = useState('');
  const [observations, setObservations] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleBack = useCallback(() => {
    if (!companyId) return;
    router.replace({
      pathname: `/companies/${companyId}/stock` as any,
      params: { ...(companyName ? { companyName } : {}), ...(isEmployee ? { role: 'EMPLOYEE' } : {}) },
    } as any);
  }, [companyId, companyName, isEmployee, router]);

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      handleBack();
      return true;
    });
    return () => subscription.remove();
  }, [handleBack]);

  const handleSubmit = async () => {
    if (!companyId) return;
    const trimmedName = name.trim();
    const trimmedUnit = unitOfMeasure.trim();
    if (trimmedName.length < 2) {
      setErrorMessage('Informe um nome com pelo menos 2 caracteres.');
      return;
    }
    if (!group) {
      setErrorMessage('Selecione o grupo de armazenamento.');
      return;
    }
    if (!trimmedUnit) {
      setErrorMessage('Selecione a unidade de medida.');
      return;
    }

    setErrorMessage(null);
    setIsSubmitting(true);
    try {
      await createProduct(companyId, {
        name: trimmedName,
        group,
        unitOfMeasure: trimmedUnit,
        observations,
      });
      router.replace({
        pathname: `/companies/${companyId}/stock` as any,
        params: {
          created: Date.now().toString(),
          ...(companyName ? { companyName } : {}),
          ...(isEmployee ? { role: 'EMPLOYEE' } : {}),
        },
      } as any);
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError
          ? error.message
          : 'Não foi possível cadastrar o produto. Tente novamente.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <StatusBar style="light" />
      <AppHeader />
      <ChecklistHeader companyName={companyName} title="Novo produto" onBack={handleBack} />
      <ProductFields
        name={name}
        group={group}
        unitOfMeasure={unitOfMeasure}
        observations={observations}
        errorMessage={errorMessage}
        isSubmitting={isSubmitting}
        onNameChange={setName}
        onGroupChange={setGroup}
        onUnitOfMeasureChange={setUnitOfMeasure}
        onObservationsChange={setObservations}
        onSubmit={handleSubmit}
        onCancel={handleBack}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: colors.surface, flex: 1 },
});
