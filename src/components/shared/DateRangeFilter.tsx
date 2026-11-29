import type { DateRangeValue } from '@/src/types';
import { getTodayISO } from '@/src/utils/interest';

interface DateRangeFilterProps {
  value: DateRangeValue;
  onChange: (value: DateRangeValue) => void;
}

function getMonthOffsetISO(monthsBack: number): string {
  const now = new Date();
  const d = new Date(now.getFullYear(), now.getMonth() - monthsBack, 1);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function DateRangeFilter({ value, onChange }: DateRangeFilterProps) {
  const today = getTodayISO();

  const applyPreset = (preset: DateRangeValue['preset']) => {
    if (preset === 'all') {
      onChange({ preset: 'all', from: '', to: '' });
    } else if (preset === 'this_month') {
      onChange({ preset: 'this_month', from: getMonthOffsetISO(0), to: today });
    } else if (preset === 'last_3_months') {
      onChange({ preset: 'last_3_months', from: getMonthOffsetISO(2), to: today });
    } else if (preset === 'last_6_months') {
      onChange({ preset: 'last_6_months', from: getMonthOffsetISO(5), to: today });
    } else {
      onChange({ ...value, preset: 'custom' });
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200/80">
        {(
          [
            ['all', 'All Time'],
            ['this_month', 'This Month'],
            ['last_3_months', '3 Months'],
            ['last_6_months', '6 Months'],
            ['custom', 'Custom'],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => applyPreset(key)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              value.preset === key
                ? 'bg-white text-[#0F1D3A] shadow-xs border border-slate-200/60'
                : 'text-slate-600 hover:text-[#0F1D3A]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {value.preset === 'custom' && (
        <div className="flex items-center gap-2">
          <input
            type="date"
            aria-label="From date"
            value={value.from}
            onChange={(e) => onChange({ ...value, from: e.target.value })}
            className="h-9 px-2.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-700 tabular-nums focus:outline-none focus:border-[#0F1D3A]"
          />
          <span className="text-xs text-slate-400">to</span>
          <input
            type="date"
            aria-label="To date"
            value={value.to}
            onChange={(e) => onChange({ ...value, to: e.target.value })}
            className="h-9 px-2.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-700 tabular-nums focus:outline-none focus:border-[#0F1D3A]"
          />
        </div>
      )}
    </div>
  );
}
