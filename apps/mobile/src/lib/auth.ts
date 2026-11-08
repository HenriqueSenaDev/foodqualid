import { handleLogout, httpClient } from './http-client';

export type UserRole = 'CONSULTANT' | 'OWNER' | 'EMPLOYEE';

export type AuthenticatedUser = {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  companyId: string | null;
  companyName: string | null;
};

export type SignInResponse = {
  accessToken: string;
  refreshToken: string;
  user: AuthenticatedUser;
};

export type MessageResponse = {
  message: string;
};

export async function signIn(email: string, password: string): Promise<SignInResponse> {
  const { data } = await httpClient.post<SignInResponse>('/auth/sign-in', { email, password });

  return data;
}

export async function recoverPassword(email: string): Promise<MessageResponse> {
  const { data } = await httpClient.post<MessageResponse>('/auth/recover-password', { email });

  return data;
}

export async function logout(): Promise<void> {
  await handleLogout();
}
