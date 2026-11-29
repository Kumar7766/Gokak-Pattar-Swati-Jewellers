import { apiRequest, USE_MOCK_API } from '@/src/lib/apiClient';
import type { PaymentTransaction } from '@/src/types';

export const paymentService = {
  async list(): Promise<PaymentTransaction[]> {
    if (!USE_MOCK_API) {
      return apiRequest<PaymentTransaction[]>('/payments');
    }
    return [];
  },

  async record(
    payload: Omit<PaymentTransaction, 'id' | 'createdAt'>
  ): Promise<PaymentTransaction> {
    if (!USE_MOCK_API) {
      return apiRequest<PaymentTransaction>('/payments', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    }
    return {
      ...payload,
      id: `pay_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      createdAt: new Date().toISOString(),
    };
  },
};
