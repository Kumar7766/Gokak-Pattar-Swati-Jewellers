import { apiRequest, USE_MOCK_API } from '@/src/lib/apiClient';
import type { DateRangeValue, GirviBackupPayload, ShopSettings } from '@/src/types';

export const reportService = {
  async fetchSummaryReport(range: DateRangeValue): Promise<unknown> {
    if (!USE_MOCK_API) {
      const params = new URLSearchParams({
        from: range.from,
        to: range.to,
      });
      return apiRequest(`/reports/summary?${params.toString()}`);
    }
    return null;
  },
};

export const settingsService = {
  async updateSettings(settings: ShopSettings): Promise<ShopSettings> {
    if (!USE_MOCK_API) {
      return apiRequest<ShopSettings>('/settings', {
        method: 'PUT',
        body: JSON.stringify(settings),
      });
    }
    return settings;
  },

  async exportBackup(): Promise<GirviBackupPayload | null> {
    if (!USE_MOCK_API) {
      return apiRequest<GirviBackupPayload>('/settings/backup');
    }
    return null;
  },
};
