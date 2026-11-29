import { apiRequest, USE_MOCK_API } from '@/src/lib/apiClient';
import type { AdvanceTransaction } from '@/src/types';

export const advanceService = {
  async list(): Promise<AdvanceTransaction[]> {
    if (!USE_MOCK_API) {
      return apiRequest<AdvanceTransaction[]>('/advances');
    }
    return [];
  },

  async record(
    payload: Omit<AdvanceTransaction, 'id' | 'createdAt'>
  ): Promise<AdvanceTransaction> {
    if (!USE_MOCK_API) {
      return apiRequest<AdvanceTransaction>('/advances', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    }
    return {
      ...payload,
      id: `adv_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      createdAt: new Date().toISOString(),
    };
  },
};
