import { z } from 'zod';
import { hasCnpjLength, isValidCnpj } from './cnpj';

export const companySchema = z.object({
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

export type CompanyFormInput = z.input<typeof companySchema>;
export type CompanyFormValues = z.output<typeof companySchema>;

export const emptyCompanyForm: CompanyFormInput = {
  name: '',
  cnpj: '',
  address: '',
  ownerName: '',
  ownerEmail: '',
};
