import { httpClient } from './http-client';

export type UserRole = 'CONSULTANT' | 'OWNER' | 'EMPLOYEE';

export type AuthenticatedUser = {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
};

export type SignInResponse = {
  accessToken: string;
  refreshToken: string;
  user: AuthenticatedUser;
};

export async function signIn(email: string, password: string): Promise<SignInResponse> {
  const { data } = await httpClient.post<SignInResponse>('/auth/sign-in', { email, password });

  return data;
}
