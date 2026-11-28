import { zodResolver } from '@hookform/resolvers/zod';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppHeader } from '@/components/app-header';
import { Button, ButtonGroup } from '@/components/button';
import { EmployeeFields } from '@/components/employee-fields';
import { employeeSchema, EmployeeFormValues } from '@/lib/employee-form';
import { SecondaryHeader } from '@/components/secondary-header';
import { Toast } from '@/components/toast';
import { colors } from '@/constants/colors';
import { createEmployee } from '@/lib/employees';
import { ApiError } from '@/lib/http-client';

const emptyForm: EmployeeFormValues = { name: '', email: '', jobTitle: '' };

export default function CreateEmployeeScreen() {
  const pending = useRef(false);
  const router = useRouter();
  const { companyId, companyName } = useLocalSearchParams<{
    companyId?: string;
    companyName?: string;
  }>();
  const insets = useSafeAreaInsets();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [showSuccess, setShowSuccess] = useState(false);
  const {
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<EmployeeFormValues>({
    resolver: zodResolver(employeeSchema),
    defaultValues: emptyForm,
  });

  async function onSubmit() {
    if (pending.current) return;
    pending.current = true;
    try {
      await handleSubmit(async (values) => {
        setSubmitError(null);
        setShowSuccess(false);
        try {
          await createEmployee(values, companyId);
          reset(emptyForm);
          setShowSuccess(true);
        } catch (error) {
          const apiError =
            error instanceof ApiError
              ? error
              : new ApiError(
                  [
                    'Não foi possível cadastrar o funcionário. Tente novamente.',
                  ],
                  0,
                );
          if (apiError.status === 409 && /mail/i.test(apiError.message)) {
            setError('email', { message: apiError.message });
          } else {
            setSubmitError(apiError.messages.join('\n'));
          }
        }
      })();
    } finally {
      pending.current = false;
    }
  }

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace({
      pathname: '/employees',
      params: {
        ...(companyId ? { companyId } : {}),
        ...(companyName ? { companyName } : {}),
      },
    });
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.screen}
    >
      <StatusBar style="light" />
      <AppHeader />
      <SecondaryHeader
        companyName={companyName}
        title="Cadastrar funcionário"
        onBack={handleBack}
      />
      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: 24,
            paddingBottom: Math.max(40, insets.bottom + 24),
          },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.subtitle}>
          Insira as informações do funcionário e ao cadastrar um convite será
          enviado a ele.
        </Text>

        <View style={styles.form}>
          <EmployeeFields
            control={control}
            errors={errors}
            disabled={isSubmitting}
            onSubmit={onSubmit}
          />
        </View>

        {submitError ? (
          <Text style={styles.submitError}>{submitError}</Text>
        ) : null}
        <ButtonGroup>
          <Button
            label="Cancelar"
            variant="outline"
            onPress={handleBack}
            disabled={isSubmitting}
          />
          <Button
            label="Cadastrar"
            onPress={onSubmit}
            loading={isSubmitting}
          />
        </ButtonGroup>
        <Text style={styles.footer}>FoodQualid - Segurança em cada etapa</Text>
      </ScrollView>
      <Toast
        message="Funcionário cadastrado com sucesso. Cadastre outro se desejar."
        visible={showSuccess}
        onDismiss={() => setShowSuccess(false)}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: colors.brandDeep, flex: 1 },
  content: { flexGrow: 1, paddingHorizontal: 20 },
  title: { color: colors.white, fontSize: 27, fontWeight: '700' },
  subtitle: {
    color: colors.fieldValue,
    fontSize: 12,
    lineHeight: 16,
    marginTop: 12,
  },
  form: { marginTop: 32 },
  submitError: { color: colors.danger, fontSize: 12, marginBottom: 12 },
  footer: {
    color: colors.fieldValue,
    fontSize: 12,
    marginTop: 'auto',
    paddingTop: 40,
  },
});
