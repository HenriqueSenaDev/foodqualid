const CNPJ_LENGTH = 14;

export function onlyDigits(value: string): string {
  return value.replace(/\D/g, '');
}

export function formatCnpj(value: string): string {
  const digits = onlyDigits(value).slice(0, CNPJ_LENGTH);
  let formatted = '';

  for (let index = 0; index < digits.length; index += 1) {
    if (index === 2 || index === 5) {
      formatted += '.';
    }

    if (index === 8) {
      formatted += '/';
    }

    if (index === 12) {
      formatted += '-';
    }

    formatted += digits[index];
  }

  return formatted;
}

function checkDigit(digits: string, length: number): number {
  let sum = 0;
  let weight = length - 7;

  for (let index = 0; index < length; index += 1) {
    sum += Number(digits[index]) * weight;
    weight -= 1;

    if (weight < 2) {
      weight = 9;
    }
  }

  const remainder = sum % 11;
  return remainder < 2 ? 0 : 11 - remainder;
}

export function hasCnpjLength(value: string): boolean {
  return onlyDigits(value).length === CNPJ_LENGTH;
}

export function isValidCnpj(value: string): boolean {
  const digits = onlyDigits(value);

  if (digits.length !== CNPJ_LENGTH || /^(\d)\1{13}$/.test(digits)) {
    return false;
  }

  return checkDigit(digits, 12) === Number(digits[12]) && checkDigit(digits, 13) === Number(digits[13]);
}
