import { Eye, IndianRupee, MapPin, Pencil } from 'lucide-react';
import type { CustomerComputedSummary } from '@/src/types';
import { formatINR, formatPhone } from '@/src/utils/formatters';

interface CustomerCardProps {
  summary: CustomerComputedSummary;
  onView: () => void;
  onEdit: () => void;
  onReceivePayment: () => void;
}

export function CustomerCard({
  summary,
  onView,
  onEdit,
  onReceivePayment,
}: CustomerCardProps) {
  const { customer } = summary;
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col justify-between gap-4">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {customer.photoUrl ? (
              <img
                src={customer.photoUrl}
                alt={customer.name}
                referrerPolicy="no-referrer"
                className="w-10 h-10 rounded-lg object-cover border border-slate-200 shrink-0"
              />
            ) : (
              <div className="w-10 h-10 rounded-lg bg-[#0F1D3A]/8 text-[#0F1D3A] flex items-center justify-center text-sm font-semibold shrink-0">
                {customer.name.charAt(0).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <button
                type="button"
                onClick={onView}
                className="text-sm font-semibold text-[#0F1D3A] hover:underline truncate block text-left"
              >
                {customer.name}
              </button>
              <p className="text-xs font-mono text-slate-500">{formatPhone(customer.phone)}</p>
            </div>
          </div>
          <span className="text-xs text-slate-500 whitespace-nowrap shrink-0 tabular-nums">
            {summary.activeGirviCount} active
          </span>
        </div>

        <p className="mt-2.5 text-xs text-slate-500 flex items-start gap-1.5 line-clamp-2">
          <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5 text-slate-400" />
          <span>{customer.address}</span>
        </p>

        <div className="mt-4 pt-3 border-t border-slate-100 grid grid-cols-2 gap-3 text-xs">
          <div>
            <p className="text-slate-500">Pending Principal</p>
            <p className="font-semibold text-[#0F1D3A] tabular-nums mt-0.5">
              {formatINR(summary.totalPendingPrincipal)}
            </p>
          </div>
          <div className="text-right">
            <p className="text-slate-500">Interest Due</p>
            <p className="font-semibold text-amber-700 tabular-nums mt-0.5">
              {formatINR(summary.totalOutstandingInterest)}
            </p>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onView}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:border-[#0F1D3A]"
          >
            <Eye className="w-3.5 h-3.5" />
            Details
          </button>
          <button
            type="button"
            onClick={onEdit}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:border-[#0F1D3A]"
          >
            <Pencil className="w-3.5 h-3.5" />
            Edit
          </button>
        </div>
        <button
          type="button"
          onClick={onReceivePayment}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0F1D3A] text-white text-xs font-medium hover:bg-[#172B54] whitespace-nowrap shrink-0"
        >
          <IndianRupee className="w-3.5 h-3.5" />
          Receive
        </button>
      </div>
    </div>
  );
}
