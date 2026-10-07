import { zodResolver } from '@hookform/resolvers/zod';
import { useCallback, useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { colors } from '@/constants/colors';
import { formatCnpj } from '@/lib/cnpj';
import {
  CompanyListItem,
  listCompanies,
  updateCompany,
} from '@/lib/companies';
import {
  companySchema,
  CompanyFormInput,
  CompanyFormValues,
  emptyCompanyForm,
} from '@/lib/company-schema';
import { ApiError } from '@/lib/http-client';

import { Button } from './button';
import { ConfirmSaveCompanyModal } from './confirm-save-company-modal';
import { Spinner } from './spinner';
import { TextField } from './text-field';

type EditCompanyModalProps = {
  visible: boolean;
  companyId: string;
  onCancel: () => void;
  onSaved: (company: CompanyListItem) => void;
};

function EditCompanyModalContent({
  companyId,
  onCancel,
  onSaved,
}: {
  companyId: string;
  onCancel: () => void;
  onSaved: (company: CompanyListItem) => void;
}) {
  const [loadingInitial, setLoadingInitial] = useState(true);
  const [initialError, setInitialError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [confirmVisible, setConfirmVisible] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { control, handleSubmit, reset, setError, formState, getValues } = useForm<
    CompanyFormInput,
    unknown,
    CompanyFormValues
  >({
    resolver: zodResolver(companySchema),
    defaultValues: emptyCompanyForm,
  });

  const { errors } = formState;

  const fetchCompanyData = useCallback(async () => {
    try {
      const companies = await listCompanies();
      let company = companies.find((c) => c.id === companyId);
      if (!company) {
        const archived = await listCompanies(true);
        company = archived.find((c) => c.id === companyId);
      }

      if (company) {
        reset({
          name: company.name,
          cnpj: formatCnpj(company.cnpj),
          address: company.address ?? '',
          ownerName: company.ownerName,
          ownerEmail: company.ownerEmail,
        });
        setLoadingInitial(false);
      } else {
        setInitialError('Empresa não encontrada.');
        setLoadingInitial(false);
      }
    } catch (error) {
      setInitialError(
        error instanceof ApiError
          ? error.message
          : 'Não foi possível carregar as informações da empresa.',
      );
      setLoadingInitial(false);
    }
  }, [companyId, reset]);

  useEffect(() => {
    let ignore = false;

    async function initialFetch() {
      try {
        const companies = await listCompanies();
        let company = companies.find((c) => c.id === companyId);
        if (!company) {
          const archived = await listCompanies(true);
          company = archived.find((c) => c.id === companyId);
        }

        if (ignore) return;

        if (company) {
          reset({
            name: company.name,
            cnpj: formatCnpj(company.cnpj),
            address: company.address ?? '',
            ownerName: company.ownerName,
            ownerEmail: company.ownerEmail,
          });
          setLoadingInitial(false);
        } else {
          setInitialError('Empresa não encontrada.');
          setLoadingInitial(false);
        }
      } catch (error) {
        if (ignore) return;
        setInitialError(
          error instanceof ApiError
            ? error.message
            : 'Não foi possível carregar as informações da empresa.',
        );
        setLoadingInitial(false);
      }
    }

    void initialFetch();

    return () => {
      ignore = true;
    };
  }, [companyId, reset]);

  const handleRetry = () => {
    setLoadingInitial(true);
    setInitialError(null);
    void fetchCompanyData();
  };

  const handleCancel = () => {
    setConfirmVisible(false);
    setSubmitError(null);
    onCancel();
  };

  const handleOpenConfirm = handleSubmit(() => {
    setSubmitError(null);
    setConfirmVisible(true);
  });

  const handleConfirmSave = async () => {
    const values = getValues();
    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const updated = await updateCompany(companyId, values);
      setConfirmVisible(false);
      onSaved(updated);
    } catch (error) {
      setConfirmVisible(false);
      const apiError =
        error instanceof ApiError
          ? error
          : new ApiError(['Não foi possível atualizar a empresa. Tente novamente.'], 0);
      const joined = apiError.messages.join(' ');

      if (apiError.status === 409 && /cnpj/i.test(joined)) {
        setError('cnpj', { message: apiError.messages[0] });
        return;
      }

      if (apiError.status === 409 && /mail/i.test(joined)) {
        setError('ownerEmail', { message: apiError.messages[0] });
        return;
      }

      setSubmitError(apiError.messages.join('\n'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <Modal
        animationType="fade"
        onRequestClose={handleCancel}
        transparent
        visible={!confirmVisible}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.overlay}
        >
          <View style={styles.card}>
            {loadingInitial ? (
              <View style={styles.loadingContainer}>
                <Spinner color={colors.white} size="large" />
                <Text style={styles.loadingText}>Carregando dados da empresa...</Text>
              </View>
            ) : initialError ? (
              <View style={styles.errorContainer}>
                <Text style={styles.errorText}>{initialError}</Text>
                <View style={styles.actions}>
                  <Button
                    label="Cancelar"
                    variant="outline"
                    onPress={handleCancel}
                    style={styles.action}
                  />
                  <Button
                    label="Tentar novamente"
                    onPress={handleRetry}
                    style={styles.action}
                  />
                </View>
              </View>
            ) : (
              <ScrollView
                contentContainerStyle={styles.scrollContent}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
              >
                <Text style={styles.title}>Editar empresa</Text>

                <View style={styles.form}>
                  <Controller
                    control={control}
                    name="name"
                    render={({ field }) => (
                      <TextField
                        label="Nome da empresa"
                        required
                        placeholder="Nome fantasia"
                        autoCapitalize="words"
                        value={field.value}
                        onChangeText={field.onChange}
                        onBlur={field.onBlur}
                        error={errors.name?.message}
                      />
                    )}
                  />

                  <Controller
                    control={control}
                    name="cnpj"
                    render={({ field }) => (
                      <TextField
                        label="CNPJ"
                        required
                        placeholder="00.000.000/0000-00"
                        keyboardType="number-pad"
                        maxLength={18}
                        value={field.value}
                        onChangeText={(text) => field.onChange(formatCnpj(text))}
                        onBlur={field.onBlur}
                        error={errors.cnpj?.message}
                      />
                    )}
                  />

                  <Controller
                    control={control}
                    name="address"
                    render={({ field }) => (
                      <TextField
                        label="Endereço"
                        placeholder="Centro, 123, Quixadá, CE"
                        value={field.value}
                        onChangeText={field.onChange}
                        onBlur={field.onBlur}
                        error={errors.address?.message}
                      />
                    )}
                  />

                  <Controller
                    control={control}
                    name="ownerName"
                    render={({ field }) => (
                      <TextField
                        label="Nome do proprietário"
                        required
                        placeholder="Proprietário Empresarial"
                        autoCapitalize="words"
                        value={field.value}
                        onChangeText={field.onChange}
                        onBlur={field.onBlur}
                        error={errors.ownerName?.message}
                      />
                    )}
                  />

                  <Controller
                    control={control}
                    name="ownerEmail"
                    render={({ field }) => (
                      <TextField
                        label="E-mail do proprietário"
                        required
                        placeholder="proprietário@empresa.com"
                        autoCapitalize="none"
                        autoComplete="email"
                        keyboardType="email-address"
                        value={field.value}
                        onChangeText={field.onChange}
                        onBlur={field.onBlur}
                        error={errors.ownerEmail?.message}
                      />
                    )}
                  />
                </View>

                {submitError ? <Text style={styles.submitError}>{submitError}</Text> : null}

                <View style={styles.actions}>
                  <Button
                    label="Cancelar"
                    variant="outline"
                    onPress={handleCancel}
                    style={styles.action}
                  />
                  <Button
                    label="Salvar alterações"
                    onPress={handleOpenConfirm}
                    style={styles.action}
                  />
                </View>
              </ScrollView>
            )}
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <ConfirmSaveCompanyModal
        visible={confirmVisible}
        loading={isSubmitting}
        onCancel={() => setConfirmVisible(false)}
        onConfirm={() => void handleConfirmSave()}
      />
    </>
  );
}

export function EditCompanyModal({
  visible,
  companyId,
  onCancel,
  onSaved,
}: EditCompanyModalProps) {
  if (!visible) return null;

  return (
    <EditCompanyModalContent
      key={companyId}
      companyId={companyId}
      onCancel={onCancel}
      onSaved={onSaved}
    />
  );
}

const styles = StyleSheet.create({
  overlay: {
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    flex: 1,
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    backgroundColor: colors.brandDeep,
    borderRadius: 16,
    maxHeight: '90%',
    maxWidth: 400,
    padding: 20,
    width: '100%',
  },
  scrollContent: {
    flexGrow: 1,
  },
  title: {
    color: colors.white,
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 8,
  },
  form: {
    marginTop: 12,
  },
  loadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 32,
  },
  loadingText: {
    color: colors.white,
    fontSize: 14,
    marginTop: 12,
  },
  errorContainer: {
    alignItems: 'center',
    paddingVertical: 16,
  },
  errorText: {
    color: colors.danger,
    fontSize: 14,
    marginBottom: 16,
    textAlign: 'center',
  },
  submitError: {
    color: colors.danger,
    fontSize: 12,
    marginBottom: 12,
  },
  actions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 16,
  },
  action: {
    flex: 1,
  },
});
