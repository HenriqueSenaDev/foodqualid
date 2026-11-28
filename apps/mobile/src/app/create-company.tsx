import { MaterialCommunityIcons } from '@expo/vector-icons';
import { zodResolver } from '@hookform/resolvers/zod';
import { useFocusEffect, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useRef, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppHeader } from '@/components/app-header';
import { Button, ButtonGroup } from '@/components/button';
import { TextField } from '@/components/text-field';
import { colors } from '@/constants/colors';
import { formatCnpj } from '@/lib/cnpj';
import { createCompany } from '@/lib/companies';
import {
  companySchema,
  CompanyFormInput,
  CompanyFormValues,
  emptyCompanyForm as emptyForm,
} from '@/lib/company-schema';
import { ApiError } from '@/lib/http-client';

export default function CreateCompanyScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [submitError, setSubmitError] = useState<string | null>(null);
  // Evita dois cadastros (e dois toasts) num toque duplo antes do botão travar.
  const isSubmittingRef = useRef(false);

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

  const submitCompany = async (values: CompanyFormValues) => {
    setSubmitError(null);

    try {
      const company = await createCompany(values);
      // Só navega após a API confirmar; o id identifica esta operação no toast.
      router.replace({
        pathname: '/consultant-home',
        params: { created: company.id },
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
  };

  const onSubmit = () => {
    if (isSubmittingRef.current) return;
    isSubmittingRef.current = true;

    void handleSubmit(submitCompany)().finally(() => {
      isSubmittingRef.current = false;
    });
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.screen}
    >
      <StatusBar style="light" />
      <AppHeader />
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: 24, paddingBottom: Math.max(40, insets.bottom + 24) },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.titleRow}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Voltar"
            disabled={isSubmitting}
            hitSlop={12}
            onPress={goToHome}
            style={({ pressed }) => [styles.backButton, pressed && styles.backPressed]}
          >
            <MaterialCommunityIcons name="arrow-left" size={24} color={colors.white} />
          </Pressable>
          <Text style={styles.title}>Cadastrar empresa</Text>
        </View>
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

        <ButtonGroup>
          <Button
            label="Cancelar"
            variant="outline"
            onPress={goToHome}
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
  titleRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  backButton: {
    alignItems: 'center',
    borderRadius: 20,
    justifyContent: 'center',
    marginLeft: -6,
    padding: 6,
  },
  backPressed: {
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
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
  footer: {
    color: colors.fieldValue,
    fontSize: 12,
    marginTop: 'auto',
    paddingTop: 40,
  },
});