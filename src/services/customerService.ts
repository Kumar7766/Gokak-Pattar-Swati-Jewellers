import { apiRequest, USE_MOCK_API } from '@/src/lib/apiClient';
import type { Customer } from '@/src/types';

export const customerService = {
  async list(): Promise<Customer[]> {
    if (!USE_MOCK_API) {
      return apiRequest<Customer[]>('/customers');
    }
    return [];
  },

  async create(payload: Omit<Customer, 'id' | 'createdAt' | 'updatedAt'>): Promise<Customer> {
    if (!USE_MOCK_API) {
      return apiRequest<Customer>('/customers', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    }
    const now = new Date().toISOString();
    return {
      ...payload,
      id: `cust_${Date.now()}`,
      createdAt: now,
      updatedAt: now,
    };
  },

  async update(id: string, payload: Partial<Customer>): Promise<Customer> {
    if (!USE_MOCK_API) {
      return apiRequest<Customer>(`/customers/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
    }
    return {
      ...(payload as Customer),
      id,
      updatedAt: new Date().toISOString(),
    };
  },

  async remove(id: string): Promise<void> {
    if (!USE_MOCK_API) {
      await apiRequest(`/customers/${id}`, { method: 'DELETE' });
    }
  },
};
