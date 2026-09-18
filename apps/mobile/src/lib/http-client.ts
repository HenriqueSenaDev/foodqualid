import { create, isAxiosError } from 'axios';

const NETWORK_ERROR_MESSAGE =
  'Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.';

export const httpClient = create({
  baseURL: process.env.EXPO_PUBLIC_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
});

export function setAuthorizationHeader(accessToken: string): void {
  httpClient.defaults.headers.common.Authorization = `Bearer ${accessToken}`;
}

export function readErrorMessage(error: unknown, fallback: string): string {
  if (!isAxiosError(error)) {
    return fallback;
  }

  if (!error.response) {
    return NETWORK_ERROR_MESSAGE;
  }

  const data = error.response.data as { message?: unknown } | undefined;
  const message = data?.message;

  if (typeof message === 'string' && message.trim().length > 0) {
    return message;
  }

  if (Array.isArray(message)) {
    const texts = message.filter(
      (item): item is string => typeof item === 'string' && item.trim().length > 0,
    );

    if (texts.length > 0) {
      return texts.join('\n');
    }
  }

  return fallback;
}
