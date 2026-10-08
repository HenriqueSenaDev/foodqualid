import { Control, Controller, FieldErrors } from 'react-hook-form';
import { EmployeeFormValues } from '@/lib/employee-form';
import { TextField } from './text-field';

type Props = {
  control: Control<EmployeeFormValues>;
  errors: FieldErrors<EmployeeFormValues>;
  disabled: boolean;
  onSubmit: () => void;
};

export function EmployeeFields({ control, errors, disabled, onSubmit }: Props) {
  return (
    <>
      <Controller
        control={control}
        name="name"
        render={({ field }) => (
          <TextField
            label="Nome do funcionário"
            required
            placeholder="Nome do funcionário"
            autoCapitalize="words"
            maxLength={120}
            editable={!disabled}
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={errors.name?.message}
          />
        )}
      />
      <Controller
        control={control}
        name="jobTitle"
        render={({ field }) => (
          <TextField
            label="Função"
            required
            placeholder="Cozinheiro"
            autoCapitalize="sentences"
            maxLength={120}
            editable={!disabled}
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={errors.jobTitle?.message}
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
            editable={!disabled}
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            onSubmitEditing={onSubmit}
            returnKeyType="done"
            error={errors.email?.message}
          />
        )}
      />
    </>
  );
}
