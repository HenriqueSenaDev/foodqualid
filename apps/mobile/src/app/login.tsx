import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { z } from 'zod';

import { AuthScreen } from '@/components/auth-screen';
import { BrandHeader } from '@/components/brand-header';
import { Button } from '@/components/button';
import { PasswordField } from '@/components/password-field';
import { TextField } from '@/components/text-field';
import { colors } from '@/constants/colors';
import { signIn } from '@/lib/auth';
import { byteLength, EMAIL_MAX_LENGTH, PASSWORD_MAX_BYTES } from '@/lib/credentials';
import { setAuthorizationHeader, toApiError } from '@/lib/http-client';
import { saveTokens } from '@/lib/session';

const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Informe seu e-mail.')
    .max(EMAIL_MAX_LENGTH, `O e-mail deve ter no máximo ${EMAIL_MAX_LENGTH} caracteres.`)
    .pipe(z.email('Informe um e-mail válido.')),
  password: z
    .string()
    .min(6, 'A senha deve ter pelo menos 6 caracteres.')
    .refine(
      (value) => byteLength(value) <= PASSWORD_MAX_BYTES,
      `A senha deve ter no máximo ${PASSWORD_MAX_BYTES} caracteres.`,
    ),
});

type LoginFormInput = z.input<typeof loginSchema>;
type LoginFormValues = z.output<typeof loginSchema>;

const emptyForm: LoginFormInput = {
  email: '',
  password: '',
};

export default function LoginScreen() {
  const router = useRouter();
  const [submitError, setSubmitError] = useState<string | null>(null);

  const { control, handleSubmit, formState } = useForm<
    LoginFormInput,
    unknown,
    LoginFormValues
  >({
    resolver: zodResolver(loginSchema),
    defaultValues: emptyForm,
  });

  const { errors, isSubmitting } = formState;

  const onSubmit = handleSubmit(async ({ email, password }) => {
    setSubmitError(null);

    try {
      const { accessToken, refreshToken, user } = await signIn(email, password);

      await saveTokens(accessToken, refreshToken);
      setAuthorizationHeader(accessToken);
      if (user.role === 'CONSULTANT') {
        router.replace('/consultant-home');
      } else {
        router.replace({
          pathname: '/home',
          params: {
            role: user.role,
            ...(user.role === 'EMPLOYEE' && user.companyId ? { id: user.companyId } : {}),
            ...(user.role === 'EMPLOYEE' && user.companyName
              ? { companyName: user.companyName }
              : {}),
          },
        });
      }
    } catch (error) {
      setSubmitError(toApiError(error, 'Não foi possível entrar. Tente novamente.').message);
    }
  });

  return (
    <AuthScreen header={<BrandHeader />} showFooter>
      <Text style={styles.sectionTitle}>Acessar conta</Text>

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
            error={errors.email?.message}
          />
        )}
      />

      <Controller
        control={control}
        name="password"
        render={({ field }) => (
          <PasswordField
            label="Senha"
            autoComplete="password"
            placeholder="********"
            maxLength={PASSWORD_MAX_BYTES}
            showLimitReached
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            onSubmitEditing={onSubmit}
            returnKeyType="done"
            error={errors.password?.message}
          />
        )}
      />

      <Pressable
        accessibilityRole="link"
        hitSlop={8}
        onPress={() => router.push('/recover-password')}
        style={styles.forgotPassword}
      >
        <Text style={styles.forgotPasswordLabel}>Esqueci minha senha</Text>
      </Pressable>

      {submitError ? <Text style={styles.submitError}>{submitError}</Text> : null}

      <View style={styles.actions}>
        <Button label="Entrar" onPress={onSubmit} loading={isSubmitting} />
      </View>
    </AuthScreen>
  );
}

const styles = StyleSheet.create({
  sectionTitle: {
    color: colors.brandLime,
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 18,
  },
  forgotPassword: {
    alignSelf: 'flex-start',
    marginTop: 4,
  },
  forgotPasswordLabel: {
    color: colors.brandLime,
    fontSize: 12,
    fontWeight: '700',
  },
  submitError: {
    color: colors.danger,
    fontSize: 12,
    lineHeight: 16,
    marginTop: 16,
  },
  actions: {
    marginTop: 24,
  },
});
