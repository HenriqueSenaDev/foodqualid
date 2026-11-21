const ACCESS_TOKEN_KEY = 'accessToken';
const REFRESH_TOKEN_KEY = 'refreshToken';
const USER_FULL_NAME_KEY = 'userFullName';

export async function saveTokens(accessToken: string, refreshToken: string): Promise<void> {
  window.sessionStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
  window.sessionStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
}

export async function getAccessToken(): Promise<string | null> {
  return typeof window === 'undefined'
    ? null
    : window.sessionStorage.getItem(ACCESS_TOKEN_KEY);
}

export async function getRefreshToken(): Promise<string | null> {
  return typeof window === 'undefined'
    ? null
    : window.sessionStorage.getItem(REFRESH_TOKEN_KEY);
}

export async function clearTokens(): Promise<void> {
  if (typeof window === 'undefined') return;
  window.sessionStorage.removeItem(ACCESS_TOKEN_KEY);
  window.sessionStorage.removeItem(REFRESH_TOKEN_KEY);
  window.sessionStorage.removeItem(USER_FULL_NAME_KEY);
}

export async function saveUserFullName(fullName: string): Promise<void> {
  if (typeof window === 'undefined') return;
  window.sessionStorage.setItem(USER_FULL_NAME_KEY, fullName);
}

export async function getUserFullName(): Promise<string | null> {
  return typeof window === 'undefined'
    ? null
    : window.sessionStorage.getItem(USER_FULL_NAME_KEY);
}
