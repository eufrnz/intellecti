import { apiRequest } from './http';

export interface AccountDTO {
  username: string;
  email: string;
  role: 'ROLE_STUDENT' | 'ROLE_TEACHER';
  firstName: string | null;
  lastName: string | null;
  createdAt: string | null;
}

export interface AccountUpdate {
  username: string;
  email: string;
  firstName: string;
  lastName: string;
}

export function fetchAccount(): Promise<AccountDTO> {
  return apiRequest<AccountDTO>('/account', { errorMessage: 'Não foi possível carregar sua conta.' });
}

export function updateAccount(body: AccountUpdate): Promise<{ account: AccountDTO; token: string }> {
  return apiRequest('/account', { method: 'PUT', body, errorMessage: 'Não foi possível salvar seus dados.' });
}

export function changePassword(currentPassword: string, newPassword: string): Promise<void> {
  return apiRequest('/account/password', {
    method: 'PUT',
    body: { currentPassword, newPassword },
    errorMessage: 'Não foi possível trocar a senha.',
  });
}
