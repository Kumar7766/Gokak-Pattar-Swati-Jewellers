import { apiRequest, USE_MOCK_API } from '@/src/lib/apiClient';
import type { GirviAccount } from '@/src/types';

export const girviService = {
  async list(): Promise<GirviAccount[]> {
    if (!USE_MOCK_API) {
      return apiRequest<GirviAccount[]>('/girvi-accounts');
    }
    return [];
  },

  async create(
    payload: Omit<GirviAccount, 'id' | 'createdAt' | 'updatedAt'>
  ): Promise<GirviAccount> {
    if (!USE_MOCK_API) {
      return apiRequest<GirviAccount>('/girvi-accounts', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    }
    const now = new Date().toISOString();
    return {
      ...payload,
      id: `grv_${Date.now()}`,
      createdAt: now,
      updatedAt: now,
    };
  },

  async update(id: string, payload: Partial<GirviAccount>): Promise<GirviAccount> {
    if (!USE_MOCK_API) {
      return apiRequest<GirviAccount>(`/girvi-accounts/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
    }
    return {
      ...(payload as GirviAccount),
      id,
      updatedAt: new Date().toISOString(),
    };
  },

  async remove(id: string): Promise<void> {
    if (!USE_MOCK_API) {
      await apiRequest(`/girvi-accounts/${id}`, { method: 'DELETE' });
    }
  },
};
