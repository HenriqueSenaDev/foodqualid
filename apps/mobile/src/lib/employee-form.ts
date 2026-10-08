import { z } from 'zod';

export const employeeSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Informe ao menos 2 caracteres.')
    .max(120, 'Informe no máximo 120 caracteres.'),
  jobTitle: z
    .string()
    .trim()
    .min(1, 'Informe a função do funcionário.')
    .max(120, 'Informe no máximo 120 caracteres.'),
  email: z
    .string()
    .trim()
    .min(1, 'Informe o e-mail do funcionário.')
    .pipe(z.email('Informe um e-mail válido.')),
});

export type EmployeeFormValues = z.infer<typeof employeeSchema>;
