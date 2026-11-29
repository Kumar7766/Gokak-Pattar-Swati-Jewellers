import { apiRequest, USE_MOCK_API } from '@/src/lib/apiClient';
import { DEFAULT_USER_ACCOUNT } from '@/src/lib/mockData';
import type { UserAccount } from '@/src/types';

export const authService = {
  async signIn(email: string, _password: string): Promise<UserAccount> {
    if (!USE_MOCK_API) {
      return apiRequest<UserAccount>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password: _password }),
      });
    }
    return {
      ...DEFAULT_USER_ACCOUNT,
      email: email || DEFAULT_USER_ACCOUNT.email,
      isAuthenticated: true,
    };
  },

  async createAccount(name: string, email: string, _password: string): Promise<UserAccount> {
    if (!USE_MOCK_API) {
      return apiRequest<UserAccount>('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ name, email, password: _password }),
      });
    }
    return {
      id: `usr_${Date.now()}`,
      name,
      email,
      role: 'Owner',
      isAuthenticated: true,
    };
  },

  async requestPasswordReset(email: string): Promise<{ message: string }> {
    if (!USE_MOCK_API) {
      return apiRequest<{ message: string }>('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
    }
    return {
      message: `Password reset instructions prepared for ${email}. Connect backend mailer to send live emails.`,
    };
  },

  async signOut(): Promise<void> {
    if (!USE_MOCK_API) {
      await apiRequest('/auth/logout', { method: 'POST' });
    }
  },
};
