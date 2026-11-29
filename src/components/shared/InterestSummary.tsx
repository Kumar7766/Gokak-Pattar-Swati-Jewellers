import type { GirviComputedSummary } from '@/src/types';
import { formatDate, formatINR } from '@/src/utils/formatters';

interface InterestSummaryProps {
  summary: GirviComputedSummary;
}

export function InterestSummary({ summary }: InterestSummaryProps) {
  const {
    girvi,
    pendingPrincipal,
    completedMonths,
    monthlyInterestAmount,
    accruedInterest,
    interestPaid,
    outstandingInterest,
  } = summary;

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5">
      <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div>
          <h3 className="text-sm font-semibold text-[#0F1D3A]">
            Interest Calculation Ledger
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Simple interest · Completed calendar months only · No compounding
          </p>
        </div>
        <span className="text-xs font-mono text-slate-600">{girvi.pledgeNumber}</span>
      </div>

      <dl className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-4">
        <div>
          <dt className="text-xs text-slate-500">Principal Base</dt>
          <dd className="mt-0.5 text-sm font-semibold text-slate-900 tabular-nums">
            {formatINR(pendingPrincipal > 0 ? pendingPrincipal : girvi.loanAmount)}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-slate-500">Monthly Interest Rate</dt>
          <dd className="mt-0.5 text-sm font-semibold text-slate-900 tabular-nums">
            {girvi.monthlyInterestRate}% / mo ({formatINR(monthlyInterestAmount)})
          </dd>
        </div>
        <div>
          <dt className="text-xs text-slate-500">Interest Start Date</dt>
          <dd className="mt-0.5 text-sm font-semibold text-slate-900 tabular-nums">
            {formatDate(girvi.interestStartDate)}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-slate-500">Completed Months</dt>
          <dd className="mt-0.5 text-sm font-semibold text-[#0F1D3A] tabular-nums">
            {completedMonths} {completedMonths === 1 ? 'month' : 'months'}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-slate-500">Accrued Interest</dt>
          <dd className="mt-0.5 text-sm font-semibold text-slate-900 tabular-nums">
            {formatINR(accruedInterest)}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-slate-500">Interest Already Paid</dt>
          <dd className="mt-0.5 text-sm font-semibold text-emerald-700 tabular-nums">
            {formatINR(interestPaid)}
          </dd>
        </div>
      </dl>

      <div className="mt-4 pt-3 border-t border-slate-200 flex items-baseline justify-between">
        <span className="text-sm font-semibold text-slate-700">Outstanding Interest Due</span>
        <span className="text-lg font-bold text-amber-700 tabular-nums">
          {formatINR(outstandingInterest)}
        </span>
      </div>
    </div>
  );
}
