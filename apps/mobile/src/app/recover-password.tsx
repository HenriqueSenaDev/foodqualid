import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { z } from 'zod';

import { AuthScreen } from '@/components/auth-screen';
import { Button } from '@/components/button';
import { TextField } from '@/components/text-field';
import { Toast } from '@/components/toast';
import { colors } from '@/constants/colors';
import { recoverPassword } from '@/lib/auth';
import { EMAIL_MAX_LENGTH } from '@/lib/credentials';
import { toApiError } from '@/lib/http-client';

const recoverPasswordSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Informe seu e-mail.')
    .max(EMAIL_MAX_LENGTH, `O e-mail deve ter no máximo ${EMAIL_MAX_LENGTH} caracteres.`)
    .pipe(z.email('Informe um e-mail válido.')),
});

type RecoverPasswordFormInput = z.input<typeof recoverPasswordSchema>;
type RecoverPasswordFormValues = z.output<typeof recoverPasswordSchema>;

export default function RecoverPasswordScreen() {
  const router = useRouter();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);

  const { control, handleSubmit, formState } = useForm<
    RecoverPasswordFormInput,
    unknown,
    RecoverPasswordFormValues
  >({
    resolver: zodResolver(recoverPasswordSchema),
    defaultValues: { email: '' },
  });

  const { errors, isSubmitting } = formState;

  const onSubmit = handleSubmit(async ({ email }) => {
    setSubmitError(null);

    try {
      await recoverPassword(email);
      setIsSuccess(true);
    } catch (error) {
      setSubmitError(
        toApiError(error, 'Não foi possível solicitar a recuperação de senha. Tente novamente.')
          .message,
      );
    }
  });

  return (
    <AuthScreen
      header={
        <View>
          <Text style={styles.title}>Recuperar acesso</Text>
          <Text style={styles.subtitle}>
            Enviaremos um link para você criar uma nova senha de acesso.
          </Text>
        </View>
      }
      toast={
        <Toast
          message="Link de recuperação enviado com sucesso!"
          visible={isSuccess}
          onDismiss={() => setIsSuccess(false)}
        />
      }
    >
      <Text style={styles.sectionTitle}>Insira seu e-mail</Text>

      <Controller
        control={control}
        name="email"
        render={({ field }) => (
          <TextField
            label="E-mail"
            placeholder="nome@empresa.com"
            autoCapitalize="none"
            autoComplete="email"
            autoCorrect={false}
            keyboardType="email-address"
            textContentType="emailAddress"
            maxLength={EMAIL_MAX_LENGTH}
            showLimitReached
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            onSubmitEditing={onSubmit}
            returnKeyType="send"
            error={errors.email?.message}
          />
        )}
      />

      {submitError ? <Text style={styles.submitError}>{submitError}</Text> : null}

      <Button label="Enviar link de recuperação" onPress={onSubmit} loading={isSubmitting} />

      <Pressable
        accessibilityRole="link"
        hitSlop={8}
        onPress={() => router.back()}
        style={styles.backButton}
      >
        <Text style={styles.backButtonLabel}>Voltar para o login</Text>
      </Pressable>

      <Text style={styles.helper}>Por segurança, o link expirará em 30 minutos</Text>
    </AuthScreen>
  );
}

const styles = StyleSheet.create({
  title: {
    color: colors.white,
    fontSize: 24,
    fontWeight: '700',
    lineHeight: 30,
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: 12,
    lineHeight: 16,
    marginTop: 8,
    maxWidth: 220,
  },
  sectionTitle: {
    color: colors.brandLime,
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 18,
  },
  backButton: {
    alignSelf: 'center',
    marginTop: 18,
  },
  backButtonLabel: {
    color: colors.brandLime,
    fontSize: 13,
    fontWeight: '700',
  },
  helper: {
    color: colors.textMuted,
    fontSize: 12,
    lineHeight: 16,
    marginTop: 22,
  },
  submitError: {
    color: colors.danger,
    fontSize: 12,
    lineHeight: 16,
    marginBottom: 12,
  },
});
