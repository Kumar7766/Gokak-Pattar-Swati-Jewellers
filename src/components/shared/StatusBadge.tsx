import { AlertTriangle, CheckCircle2, Clock } from 'lucide-react';
import type { GirviStatus } from '@/src/types';

interface StatusBadgeProps {
  status: GirviStatus | 'Paid' | 'Pending' | 'Deposit' | 'Adjustment' | 'Refund';
}

export function StatusBadge({ status }: StatusBadgeProps) {
  switch (status) {
    case 'Active':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 whitespace-nowrap shrink-0">
          <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          Active
        </span>
      );
    case 'Overdue':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700 whitespace-nowrap shrink-0">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          Overdue
        </span>
      );
    case 'Closed':
    case 'Paid':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 whitespace-nowrap shrink-0">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" aria-hidden="true" />
          {status}
        </span>
      );
    case 'Pending':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 whitespace-nowrap shrink-0">
          <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          Pending
        </span>
      );
    case 'Deposit':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 whitespace-nowrap shrink-0">
          Deposit
        </span>
      );
    case 'Adjustment':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0F1D3A] whitespace-nowrap shrink-0">
          Adjusted
        </span>
      );
    case 'Refund':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 whitespace-nowrap shrink-0">
          Refund
        </span>
      );
  }
}
