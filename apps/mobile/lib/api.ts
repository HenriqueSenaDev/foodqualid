import { create, isAxiosError } from 'axios';
import * as SecureStore from 'expo-secure-store';

const API_URL = 'http://192.168.0.7:3000';

export const TOKEN_STORAGE_KEY = 'token';

export const api = create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use(async (config) => {
  const token = await SecureStore.getItemAsync(TOKEN_STORAGE_KEY);

  if (token) {
    config.headers.set('Authorization', `Bearer ${token}`);
  }

  return config;
});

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
  if (isAxiosError(error)) {
    if (!error.response) {
      return new ApiError(
        ['Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.'],
        0,
      );
    }

    return new ApiError(readErrorMessages(error.response.data, fallback), error.response.status);
  }

  return new ApiError([fallback], 0);
}

export type UserRole = 'CONSULTOR' | 'PROPRIETARIO' | 'FUNCIONARIO';

export type AuthenticatedUser = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  companyId: string | null;
};

export type LoginResponse = {
  access_token: string;
  user: AuthenticatedUser;
};

export async function login(email: string, password: string): Promise<LoginResponse> {
  try {
    const response = await api.post<LoginResponse>('/auth/login', { email, password });
    return response.data;
  } catch (error) {
    throw toApiError(error, 'Falha no login');
  }
}
