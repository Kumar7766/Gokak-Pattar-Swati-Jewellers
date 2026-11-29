import { formatINR } from '@/src/utils/formatters';

export interface FinancialSummaryRow {
  label: string;
  amount: number;
  tone?: 'default' | 'gold' | 'success' | 'danger';
  helper?: string;
}

interface FinancialSummaryProps {
  title: string;
  rows: FinancialSummaryRow[];
  totalLabel?: string;
  totalAmount?: number;
}

const toneClasses: Record<NonNullable<FinancialSummaryRow['tone']>, string> = {
  default: 'text-slate-900',
  gold: 'text-[#9C7216]',
  success: 'text-emerald-700',
  danger: 'text-red-700',
};

export function FinancialSummary({
  title,
  rows,
  totalLabel,
  totalAmount,
}: FinancialSummaryProps) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5">
      <h3 className="text-sm font-semibold text-[#0F1D3A] pb-3 border-b border-slate-100">
        {title}
      </h3>
      <dl className="mt-3 space-y-2.5">
        {rows.map((row) => (
          <div key={row.label} className="flex items-baseline justify-between gap-4">
            <div>
              <dt className="text-sm text-slate-600">{row.label}</dt>
              {row.helper && <dd className="text-xs text-slate-400">{row.helper}</dd>}
            </div>
            <dd
              className={`text-sm font-medium tabular-nums whitespace-nowrap ${
                toneClasses[row.tone || 'default']
              }`}
            >
              {formatINR(row.amount)}
            </dd>
          </div>
        ))}
      </dl>
      {totalLabel !== undefined && totalAmount !== undefined && (
        <div className="mt-4 pt-3 border-t border-slate-200 flex items-baseline justify-between gap-4">
          <span className="text-sm font-semibold text-[#0F1D3A]">{totalLabel}</span>
          <span className="text-base font-bold text-[#0F1D3A] tabular-nums whitespace-nowrap">
            {formatINR(totalAmount)}
          </span>
        </div>
      )}
    </div>
  );
}
