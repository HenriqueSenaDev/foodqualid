import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import { StyleSheet, Text } from 'react-native';
import { z } from 'zod';

import { AuthScreen } from '@/components/auth-screen';
import { BrandHeader } from '@/components/brand-header';
import { Button } from '@/components/button';
import { PasswordField } from '@/components/password-field';
import { colors } from '@/constants/colors';

const newPasswordSchema = z
  .object({
    password: z.string().min(6, 'A senha deve ter pelo menos 6 caracteres.'),
    passwordConfirmation: z.string().min(1, 'Repita a nova senha.'),
  })
  .refine((values) => values.password === values.passwordConfirmation, {
    message: 'As senhas não coincidem.',
    path: ['passwordConfirmation'],
  });

type NewPasswordFormValues = z.infer<typeof newPasswordSchema>;

export default function NewPasswordScreen() {
  const { control, handleSubmit, formState } = useForm<NewPasswordFormValues>({
    resolver: zodResolver(newPasswordSchema),
    defaultValues: { password: '', passwordConfirmation: '' },
  });

  const { errors, isSubmitting } = formState;

  const onSubmit = handleSubmit(() => undefined);

  return (
    <AuthScreen header={<BrandHeader />} showFooter>
      <Text style={styles.sectionTitle}>Criar nova senha</Text>

      <Controller
        control={control}
        name="password"
        render={({ field }) => (
          <PasswordField
            label="Nova senha"
            autoComplete="new-password"
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            returnKeyType="next"
            error={errors.password?.message}
          />
        )}
      />

      <Controller
        control={control}
        name="passwordConfirmation"
        render={({ field }) => (
          <PasswordField
            label="Repetir nova senha"
            autoComplete="new-password"
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            onSubmitEditing={onSubmit}
            returnKeyType="done"
            error={errors.passwordConfirmation?.message}
          />
        )}
      />

      <Button label="Criar nova senha" onPress={onSubmit} loading={isSubmitting} />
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
});
