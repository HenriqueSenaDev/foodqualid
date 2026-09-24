import { create, isAxiosError } from 'axios';

import { clearTokens } from './session';

const NETWORK_ERROR_MESSAGE =
  'Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.';

export const httpClient = create({
  baseURL: process.env.EXPO_PUBLIC_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
});

export function setAuthorizationHeader(accessToken: string): void {
  httpClient.defaults.headers.common.Authorization = `Bearer ${accessToken}`;
}

export function clearAuthorizationHeader(): void {
  delete httpClient.defaults.headers.common.Authorization;
}

type LogoutHandler = () => void;
let onLogoutHandler: LogoutHandler | null = null;

export function setLogoutHandler(handler: LogoutHandler): void {
  onLogoutHandler = handler;
}

export async function handleLogout(): Promise<void> {
  await clearTokens();
  clearAuthorizationHeader();
  onLogoutHandler?.();
}

export class ApiError extends Error {
  readonly status: number;
  readonly messages: string[];

  constructor(messages: string[], status: number) {
    super(messages[0]);
    Object.setPrototypeOf(this, ApiError.prototype);
    this.name = 'ApiError';
    this.status = status;
    this.messages = messages;
  }
}

function readErrorMessages(data: unknown, fallback: string): string[] {
  if (typeof data === 'object' && data !== null && 'message' in data) {
    const { message } = data as { message: unknown };

    if (typeof message === 'string' && message.trim().length > 0) {
      return [message];
    }

    if (Array.isArray(message)) {
      const messages = message.filter(
        (item): item is string => typeof item === 'string' && item.trim().length > 0,
      );

      if (messages.length > 0) {
        return messages;
      }
    }
  }

  return [fallback];
}

export function toApiError(error: unknown, fallback: string): ApiError {
  if (error instanceof ApiError) {
    return error;
  }

  if (isAxiosError(error)) {
    if (!error.response) {
      return new ApiError([NETWORK_ERROR_MESSAGE], 0);
    }

    return new ApiError(readErrorMessages(error.response.data, fallback), error.response.status);
  }

  return new ApiError([fallback], 0);
}
