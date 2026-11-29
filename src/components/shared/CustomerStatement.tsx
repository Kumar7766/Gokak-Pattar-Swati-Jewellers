import { Printer, X } from 'lucide-react';
import { useGirviStore } from '@/src/hooks/useGirviStore';
import type {
  AdvanceTransaction,
  CustomerComputedSummary,
  GirviComputedSummary,
  PaymentTransaction,
} from '@/src/types';
import { formatDate, formatINR, formatWeight } from '@/src/utils/formatters';

interface CustomerStatementProps {
  open: boolean;
  onClose: () => void;
  summary: CustomerComputedSummary;
  girvis: GirviComputedSummary[];
  payments: PaymentTransaction[];
  advances: AdvanceTransaction[];
}

export function CustomerStatement({
  open,
  onClose,
  summary,
  girvis,
  payments,
  advances,
}: CustomerStatementProps) {
  const { settings } = useGirviStore();

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 overflow-y-auto"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto bg-white rounded-xl border border-slate-200 shadow-lg print-container">
        <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-3.5 border-b border-slate-200 bg-slate-50 no-print">
          <span className="text-sm font-semibold text-[#0F1D3A]">
            Customer Statement — {summary.customer.name}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#0F1D3A] text-white text-xs font-medium rounded-lg hover:bg-[#172B54] transition-colors whitespace-nowrap shrink-0"
            >
              <Printer className="w-3.5 h-3.5" />
              Print / Save PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close statement"
              className="p-1.5 text-slate-500 hover:text-slate-800 rounded-lg"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-6 space-y-6">
          {/* Shop & Customer Header */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-slate-200">
            <div className="flex items-center gap-3">
              <img
                src={settings.shopLogoUrl}
                alt={settings.shopName}
                referrerPolicy="no-referrer"
                className="w-12 h-12 rounded-lg object-cover border border-slate-200"
              />
              <div>
                <h2
                  className="text-xl font-bold text-[#0F1D3A]"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {settings.shopName}
                </h2>
                <p className="text-xs text-slate-500">{settings.shopAddress}</p>
                <p className="text-xs text-slate-500">{settings.shopPhone}</p>
              </div>
            </div>
            <div className="sm:text-right text-xs">
              <p className="font-semibold text-[#9C7216]">Account Statement</p>
              <p className="font-semibold text-slate-900 mt-1">{summary.customer.name}</p>
              <p className="font-mono text-slate-600">{summary.customer.phone}</p>
              <p className="text-slate-500 max-w-xs sm:ml-auto">{summary.customer.address}</p>
            </div>
          </div>

          {/* Summary Row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
              <p className="text-xs text-slate-500">Total Loan</p>
              <p className="text-base font-semibold text-slate-900 tabular-nums mt-0.5">
                {formatINR(summary.totalLoanAmount)}
              </p>
            </div>
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
              <p className="text-xs text-slate-500">Total Received</p>
              <p className="text-base font-semibold text-emerald-700 tabular-nums mt-0.5">
                {formatINR(summary.totalAmountReceived)}
              </p>
            </div>
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
              <p className="text-xs text-slate-500">Pending Principal</p>
              <p className="text-base font-semibold text-[#0F1D3A] tabular-nums mt-0.5">
                {formatINR(summary.totalPendingPrincipal)}
              </p>
            </div>
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
              <p className="text-xs text-slate-500">Outstanding Interest</p>
              <p className="text-base font-semibold text-amber-700 tabular-nums mt-0.5">
                {formatINR(summary.totalOutstandingInterest)}
              </p>
            </div>
          </div>

          {/* Girvi Accounts */}
          <div>
            <h4 className="text-xs font-semibold text-slate-700 mb-2">
              Girvi Accounts ({girvis.length})
            </h4>
            <div className="border border-slate-200 rounded-lg overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="py-2 px-3 font-medium">Pledge #</th>
                    <th className="py-2 px-3 font-medium">Item</th>
                    <th className="py-2 px-3 font-medium text-right">Net Wt</th>
                    <th className="py-2 px-3 font-medium text-right">Loan</th>
                    <th className="py-2 px-3 font-medium text-right">Pending</th>
                    <th className="py-2 px-3 font-medium text-right">Int. Due</th>
                    <th className="py-2 px-3 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {girvis.map((g) => (
                    <tr key={g.girvi.id}>
                      <td className="py-2 px-3 font-mono text-slate-800">
                        {g.girvi.pledgeNumber}
                      </td>
                      <td className="py-2 px-3 text-slate-700">
                        {g.girvi.itemType} · {g.girvi.purity}
                      </td>
                      <td className="py-2 px-3 text-right tabular-nums">
                        {formatWeight(g.girvi.netWeight)}
                      </td>
                      <td className="py-2 px-3 text-right tabular-nums">
                        {formatINR(g.girvi.loanAmount)}
                      </td>
                      <td className="py-2 px-3 text-right tabular-nums font-medium">
                        {formatINR(g.pendingPrincipal)}
                      </td>
                      <td className="py-2 px-3 text-right tabular-nums text-amber-700">
                        {formatINR(g.outstandingInterest)}
                      </td>
                      <td className="py-2 px-3">{g.effectiveStatus}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Payment History */}
          {payments.length > 0 && (
            <div>
              <h4 className="text-xs font-semibold text-slate-700 mb-2">
                Payments Recorded ({payments.length})
              </h4>
              <div className="border border-slate-200 rounded-lg overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                    <tr>
                      <th className="py-2 px-3 font-medium">Receipt</th>
                      <th className="py-2 px-3 font-medium">Date</th>
                      <th className="py-2 px-3 font-medium">Type</th>
                      <th className="py-2 px-3 font-medium">Mode</th>
                      <th className="py-2 px-3 font-medium text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {payments.map((p) => (
                      <tr key={p.id}>
                        <td className="py-2 px-3 font-mono">{p.receiptNumber}</td>
                        <td className="py-2 px-3 tabular-nums">{formatDate(p.paymentDate)}</td>
                        <td className="py-2 px-3">{p.type}</td>
                        <td className="py-2 px-3">
                          {p.paymentMode}
                          {p.onlineChannel ? ` (${p.onlineChannel})` : ''}
                        </td>
                        <td className="py-2 px-3 text-right tabular-nums font-medium">
                          {formatINR(p.amount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {advances.length > 0 && (
            <div className="text-xs text-slate-600 flex items-center justify-between pt-2 border-t border-slate-200">
              <span>Remaining Customer Advance Balance</span>
              <span className="font-semibold text-emerald-700 tabular-nums">
                {formatINR(summary.remainingAdvance)}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
