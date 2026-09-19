import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import { StyleSheet, Text, View } from 'react-native';
import { z } from 'zod';

import { AuthScreen } from '@/components/auth-screen';
import { Button } from '@/components/button';
import { TextField } from '@/components/text-field';
import { colors } from '@/constants/colors';

const recoverPasswordSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Informe seu e-mail.')
    .pipe(z.email('Informe um e-mail válido.')),
});

type RecoverPasswordFormInput = z.input<typeof recoverPasswordSchema>;
type RecoverPasswordFormValues = z.output<typeof recoverPasswordSchema>;

export default function RecoverPasswordScreen() {
  const { control, handleSubmit, formState } = useForm<
    RecoverPasswordFormInput,
    unknown,
    RecoverPasswordFormValues
  >({
    resolver: zodResolver(recoverPasswordSchema),
    defaultValues: { email: '' },
  });

  const { errors, isSubmitting } = formState;

  const onSubmit = handleSubmit(() => undefined);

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
    >
      <Text style={styles.sectionTitle}>Insira seu e-mail</Text>

      <Controller
        control={control}
        name="email"
        render={({ field }) => (
          <TextField
            label="E-mail"
            placeholder="nomeexemplo@empresa.com"
            autoCapitalize="none"
            autoComplete="email"
            autoCorrect={false}
            keyboardType="email-address"
            textContentType="emailAddress"
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            onSubmitEditing={onSubmit}
            returnKeyType="send"
            error={errors.email?.message}
          />
        )}
      />

      <Button label="Enviar link de recuperação" onPress={onSubmit} loading={isSubmitting} />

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
  helper: {
    color: colors.textMuted,
    fontSize: 12,
    lineHeight: 16,
    marginTop: 22,
  },
});
