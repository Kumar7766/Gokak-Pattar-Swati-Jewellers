import { apiRequest, USE_MOCK_API } from '@/src/lib/apiClient';
import type { GirviAccount, GirviComputedSummary, PaymentTransaction } from '@/src/types';
import { computeGirviSummary } from '@/src/utils/interest';

export const interestService = {
  async calculateAccountInterest(
    girvi: GirviAccount,
    payments: PaymentTransaction[],
    asOfDate?: string
  ): Promise<GirviComputedSummary> {
    if (!USE_MOCK_API) {
      return apiRequest<GirviComputedSummary>(
        `/interest/${girvi.id}${asOfDate ? `?asOf=${asOfDate}` : ''}`
      );
    }
    return computeGirviSummary(girvi, payments, asOfDate);
  },
};
