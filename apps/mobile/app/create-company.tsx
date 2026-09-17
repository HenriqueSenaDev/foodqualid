import { zodResolver } from '@hookform/resolvers/zod';
import { useFocusEffect, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { z } from 'zod';

import { AppButton } from '@/components/ui/app-button';
import { TextField } from '@/components/ui/text-field';
import { colors } from '@/constants/colors';
import { ApiError } from '@/lib/api';
import { formatCnpj, hasCnpjLength, isValidCnpj } from '@/lib/cnpj';
import { createCompany } from '@/lib/companies';

const companySchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Informe ao menos 2 caracteres.')
    .max(120, 'Informe no máximo 120 caracteres.'),
  cnpj: z
    .string()
    .refine(hasCnpjLength, 'Informe os 14 dígitos do CNPJ.')
    .refine(isValidCnpj, 'CNPJ inválido.'),
  address: z.string().trim().max(200, 'Informe no máximo 200 caracteres.'),
  ownerName: z
    .string()
    .trim()
    .min(2, 'Informe ao menos 2 caracteres.')
    .max(120, 'Informe no máximo 120 caracteres.'),
  ownerEmail: z
    .string()
    .trim()
    .min(1, 'Informe o e-mail do proprietário.')
    .pipe(z.email('Informe um e-mail válido.')),
});

type CompanyFormInput = z.input<typeof companySchema>;
type CompanyFormValues = z.output<typeof companySchema>;

const emptyForm: CompanyFormInput = {
  name: '',
  cnpj: '',
  address: '',
  ownerName: '',
  ownerEmail: '',
};

export default function CreateCompanyScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [submitError, setSubmitError] = useState<string | null>(null);

  const { control, handleSubmit, reset, setError, formState } = useForm<
    CompanyFormInput,
    unknown,
    CompanyFormValues
  >({
    resolver: zodResolver(companySchema),
    defaultValues: emptyForm,
  });

  const { errors, isSubmitting } = formState;

  useFocusEffect(
    useCallback(() => {
      reset(emptyForm);
      setSubmitError(null);
    }, [reset]),
  );

  const goToHome = useCallback(() => router.replace('/consultant-home'), [router]);

  const onSubmit = handleSubmit(async (values) => {
    setSubmitError(null);

    try {
      await createCompany(values);
      router.replace({
        pathname: '/consultant-home',
        params: { created: Date.now().toString() },
      });
    } catch (error) {
      const apiError =
        error instanceof ApiError
          ? error
          : new ApiError(['Não foi possível cadastrar a empresa. Tente novamente.'], 0);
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
    }
  });

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.screen}
    >
      <StatusBar style="light" />
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + 32, paddingBottom: Math.max(40, insets.bottom + 24) },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.title}>Cadastrar empresa</Text>
        <Text style={styles.subtitle}>
          Insira as informações da empresa e ao cadastrar um convite será enviado ao gestor.
        </Text>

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
          <AppButton
            label="Cancelar"
            variant="outline"
            onPress={goToHome}
            disabled={isSubmitting}
            style={styles.action}
          />
          <AppButton
            label="Cadastrar"
            onPress={onSubmit}
            loading={isSubmitting}
            style={styles.action}
          />
        </View>

        <Text style={styles.footer}>FoodQualid - Segurança em cada etapa</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: colors.brandDeep,
    flex: 1,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: 20,
  },
  title: {
    color: colors.white,
    fontSize: 27,
    fontWeight: '700',
  },
  subtitle: {
    color: colors.fieldValue,
    fontSize: 12,
    lineHeight: 16,
    marginTop: 12,
  },
  form: {
    marginTop: 40,
  },
  submitError: {
    color: colors.danger,
    fontSize: 12,
    marginBottom: 12,
  },
  actions: {
    flexDirection: 'row',
    gap: 8,
  },
  action: {
    flex: 1,
  },
  footer: {
    color: colors.fieldValue,
    fontSize: 12,
    marginTop: 'auto',
    paddingTop: 40,
  },
});
