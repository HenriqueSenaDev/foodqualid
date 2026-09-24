import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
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

import { Button } from '@/components/button';
import { TextField } from '@/components/text-field';
import { Toast } from '@/components/toast';
import { colors } from '@/constants/colors';
import { createEmployee } from '@/lib/employees';
import { ApiError } from '@/lib/http-client';

const schema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Informe ao menos 2 caracteres.')
    .max(120, 'Informe no máximo 120 caracteres.'),
  email: z
    .string()
    .trim()
    .min(1, 'Informe o e-mail do funcionário.')
    .pipe(z.email('Informe um e-mail válido.')),
});

type FormInput = z.input<typeof schema>;
type FormValues = z.output<typeof schema>;
const emptyForm: FormInput = { name: '', email: '' };

export default function CreateEmployeeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [showSuccess, setShowSuccess] = useState(false);
  const {
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormInput, unknown, FormValues>({
    resolver: zodResolver(schema),
    defaultValues: emptyForm,
  });

  const onSubmit = handleSubmit(async (values) => {
    setSubmitError(null);
    setShowSuccess(false);
    try {
      await createEmployee(values);
      reset(emptyForm);
      setShowSuccess(true);
    } catch (error) {
      const apiError =
        error instanceof ApiError
          ? error
          : new ApiError(
              ['Não foi possível cadastrar o funcionário. Tente novamente.'],
              0,
            );
      if (apiError.status === 409 && /mail/i.test(apiError.message)) {
        setError('email', { message: apiError.message });
      } else {
        setSubmitError(apiError.messages.join('\n'));
      }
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
          {
            paddingTop: insets.top + 32,
            paddingBottom: Math.max(40, insets.bottom + 24),
          },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.title}>Cadastrar funcionário</Text>
        <Text style={styles.subtitle}>
          Insira as informações do funcionário e ao cadastrar um convite será
          enviado a ele.
        </Text>

        <View style={styles.form}>
          <Controller
            control={control}
            name="name"
            render={({ field }) => (
              <TextField
                label="Nome do funcionário"
                required
                placeholder="Nome do funcionário"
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
            name="email"
            render={({ field }) => (
              <TextField
                label="E-mail do funcionário"
                required
                placeholder="funcionario@empresa.com"
                autoCapitalize="none"
                autoComplete="email"
                autoCorrect={false}
                keyboardType="email-address"
                textContentType="emailAddress"
                value={field.value}
                onChangeText={field.onChange}
                onBlur={field.onBlur}
                onSubmitEditing={onSubmit}
                returnKeyType="done"
                error={errors.email?.message}
              />
            )}
          />
        </View>

        {submitError ? (
          <Text style={styles.submitError}>{submitError}</Text>
        ) : null}
        <View style={styles.actions}>
          <Button
            label="Cancelar"
            variant="outline"
            onPress={() => router.back()}
            disabled={isSubmitting}
            style={styles.action}
          />
          <Button
            label="Cadastrar"
            onPress={onSubmit}
            loading={isSubmitting}
            style={styles.action}
          />
        </View>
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
  form: { marginTop: 100 },
  submitError: { color: colors.danger, fontSize: 12, marginBottom: 12 },
  actions: { flexDirection: 'row', gap: 8 },
  action: { flex: 1 },
  footer: {
    color: colors.fieldValue,
    fontSize: 12,
    marginTop: 'auto',
    paddingTop: 40,
  },
});
