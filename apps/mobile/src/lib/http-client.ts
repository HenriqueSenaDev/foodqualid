import axios, { create, InternalAxiosRequestConfig, isAxiosError } from 'axios';

import {
  clearTokens,
  getAccessToken,
  getRefreshToken,
  saveTokens,
  saveUserFullName,
} from './session';

const NETWORK_ERROR_MESSAGE =
  'Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.';

export const AUTH_ERROR_CODES = {
  INVALID_ACCESS_TOKEN: 'INVALID_ACCESS_TOKEN',
  MISSING_ACCESS_TOKEN: 'MISSING_ACCESS_TOKEN',
  INVALID_REFRESH_TOKEN: 'INVALID_REFRESH_TOKEN',
  USER_INACTIVE: 'USER_INACTIVE',
} as const;

export type AuthErrorCode = (typeof AUTH_ERROR_CODES)[keyof typeof AUTH_ERROR_CODES];

export const httpClient = create({
  baseURL: process.env.EXPO_PUBLIC_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
});

httpClient.interceptors.request.use(async (config) => {
  if (!config.headers.Authorization && config.url !== '/auth/sign-in') {
    const accessToken = await getAccessToken();
    if (accessToken) config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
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
  readonly code?: string;

  constructor(messages: string[], status: number, code?: string) {
    super(messages[0]);
    Object.setPrototypeOf(this, ApiError.prototype);
    this.name = 'ApiError';
    this.status = status;
    this.messages = messages;
    this.code = code;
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

function readErrorCode(data: unknown): string | undefined {
  if (typeof data === 'object' && data !== null && 'code' in data) {
    const { code } = data as { code: unknown };
    if (typeof code === 'string') {
      return code;
    }
  }
  return undefined;
}

export function toApiError(error: unknown, fallback: string): ApiError {
  if (error instanceof ApiError) {
    return error;
  }

  if (isAxiosError(error)) {
    if (!error.response) {
      return new ApiError([NETWORK_ERROR_MESSAGE], 0);
    }

    return new ApiError(
      readErrorMessages(error.response.data, fallback),
      error.response.status,
      readErrorCode(error.response.data),
    );
  }

  return new ApiError([fallback], 0);
}

// Interceptor to catch 401 with INVALID_ACCESS_TOKEN and attempt automatic session refresh
let isRefreshing = false;
// Queue that stores concurrent requests that failed while the token is being refreshed
let failedQueue: {
  resolve: (token: string) => void;
  reject: (error: unknown) => void;
}[] = [];

// Resolves the queue with the new token on refresh success or rejects with error on failure
function processQueue(error: unknown | null, token: string | null = null): void {
  failedQueue.forEach((promise) => {
    if (error) {
      promise.reject(error);
    } else if (token) {
      promise.resolve(token);
    }
  });
  failedQueue = [];
}

httpClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config as
      | (InternalAxiosRequestConfig & { _retry?: boolean })
      | undefined;

    const errorCode = readErrorCode(error.response?.data);

    if (error.response?.status === 401 && errorCode === AUTH_ERROR_CODES.USER_INACTIVE) {
      await handleLogout();
      return Promise.reject(toApiError(error, 'Sessão encerrada. Faça login novamente.'));
    }

    const isTokenInvalid =
      error.response?.status === 401 &&
      (errorCode === AUTH_ERROR_CODES.INVALID_ACCESS_TOKEN ||
        errorCode === AUTH_ERROR_CODES.MISSING_ACCESS_TOKEN);

    if (isTokenInvalid && originalRequest && !originalRequest._retry) {
      if (isRefreshing) {
        return new Promise<string>((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            if (originalRequest.headers) {
              originalRequest.headers.Authorization = `Bearer ${token}`;
            }
            return httpClient(originalRequest);
          })
          .catch((err) => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const currentRefreshToken = await getRefreshToken();
        if (!currentRefreshToken) {
          throw new Error('Refresh token não encontrado');
        }

        const response = await axios.post<{
          accessToken: string;
          refreshToken: string;
          user?: { fullName?: string };
        }>(
          `${process.env.EXPO_PUBLIC_BASE_URL}/auth/refresh`,
          { refreshToken: currentRefreshToken },
          { headers: { 'Content-Type': 'application/json' } },
        );

        const { accessToken, refreshToken: newRefreshToken, user } = response.data;
        await saveTokens(accessToken, newRefreshToken);
        if (user?.fullName) await saveUserFullName(user.fullName);
        setAuthorizationHeader(accessToken);

        if (originalRequest.headers) {
          originalRequest.headers.Authorization = `Bearer ${accessToken}`;
        }
        processQueue(null, accessToken);

        return httpClient(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError);
        await handleLogout();
        return Promise.reject(
          toApiError(refreshError, 'Sessão expirada. Faça login novamente.'),
        );
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  },
);
