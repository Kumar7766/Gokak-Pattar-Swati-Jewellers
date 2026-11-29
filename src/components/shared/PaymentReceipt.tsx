import { Printer, X } from 'lucide-react';
import { useGirviStore } from '@/src/hooks/useGirviStore';
import type { Customer, GirviComputedSummary, PaymentTransaction } from '@/src/types';
import { formatDate, formatINR, formatWeight } from '@/src/utils/formatters';

interface PaymentReceiptProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  customer: Customer;
  payment?: PaymentTransaction;
  girviSummary?: GirviComputedSummary;
}

export function PaymentReceipt({
  open,
  onClose,
  title = 'Payment Receipt',
  customer,
  payment,
  girviSummary,
}: PaymentReceiptProps) {
  const { settings } = useGirviStore();

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 overflow-y-auto"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-lg bg-white rounded-xl border border-slate-200 shadow-lg overflow-hidden print-container">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 bg-slate-50 no-print">
          <span className="text-sm font-semibold text-[#0F1D3A]">{title}</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#0F1D3A] text-white text-xs font-medium rounded-lg hover:bg-[#172B54] transition-colors whitespace-nowrap shrink-0"
            >
              <Printer className="w-3.5 h-3.5" />
              Print Receipt
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close receipt"
              className="p-1.5 text-slate-500 hover:text-slate-800 rounded-lg"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-6 space-y-5">
          {/* Shop Header */}
          <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200">
            <div className="flex items-center gap-3">
              <img
                src={settings.shopLogoUrl}
                alt={settings.shopName}
                referrerPolicy="no-referrer"
                className="w-11 h-11 rounded-lg object-cover border border-slate-200 shrink-0"
              />
              <div>
                <h3
                  className="text-lg font-bold text-[#0F1D3A]"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {settings.shopName}
                </h3>
                <p className="text-xs text-slate-500">{settings.shopPhone}</p>
                <p className="text-xs text-slate-500 max-w-xs">{settings.shopAddress}</p>
              </div>
            </div>
            <div className="text-right shrink-0">
              <p className="text-xs font-semibold text-[#9C7216]">{title}</p>
              {payment && (
                <p className="text-xs font-mono text-slate-700 mt-0.5">{payment.receiptNumber}</p>
              )}
              {!payment && girviSummary && (
                <p className="text-xs font-mono text-slate-700 mt-0.5">
                  {girviSummary.girvi.pledgeNumber}
                </p>
              )}
            </div>
          </div>

          {/* Customer */}
          <div className="grid grid-cols-2 gap-4 text-xs">
            <div>
              <p className="text-slate-400">Customer Name</p>
              <p className="font-semibold text-slate-900 mt-0.5">{customer.name}</p>
              <p className="font-mono text-slate-600 mt-0.5">{customer.phone}</p>
            </div>
            <div className="text-right">
              <p className="text-slate-400">Date</p>
              <p className="font-medium text-slate-900 tabular-nums mt-0.5">
                {formatDate(payment ? payment.paymentDate : girviSummary?.girvi.pledgeDate || '')}
              </p>
              {payment && (
                <p className="text-slate-600 mt-0.5">
                  Mode: {payment.paymentMode}
                  {payment.onlineChannel ? ` (${payment.onlineChannel})` : ''}
                </p>
              )}
            </div>
          </div>

          {/* Payment Details */}
          {payment && (
            <div className="rounded-lg border border-slate-200 p-4 bg-slate-50/70 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-600">Transaction Type</span>
                <span className="font-semibold text-[#0F1D3A]">{payment.type} Payment</span>
              </div>
              {girviSummary && (
                <div className="flex justify-between">
                  <span className="text-slate-600">Girvi Account</span>
                  <span className="font-mono text-slate-800">
                    {girviSummary.girvi.pledgeNumber}
                  </span>
                </div>
              )}
              {payment.paymentMode === 'Split' && (
                <>
                  <div className="flex justify-between text-xs text-slate-600">
                    <span>Cash Received</span>
                    <span className="tabular-nums">{formatINR(payment.cashAmount)}</span>
                  </div>
                  <div className="flex justify-between text-xs text-slate-600">
                    <span>Online Received</span>
                    <span className="tabular-nums">{formatINR(payment.onlineAmount)}</span>
                  </div>
                </>
              )}
              {payment.transactionId && (
                <div className="flex justify-between text-xs text-slate-600">
                  <span>Reference / UTR</span>
                  <span className="font-mono">{payment.transactionId}</span>
                </div>
              )}
              <div className="pt-2 border-t border-slate-200 flex justify-between items-baseline">
                <span className="font-semibold text-slate-900">Amount Paid</span>
                <span className="text-lg font-bold text-emerald-700 tabular-nums">
                  {formatINR(payment.amount)}
                </span>
              </div>
            </div>
          )}

          {/* Girvi Summary */}
          {girviSummary && (
            <div className="rounded-lg border border-slate-200 p-4 space-y-2 text-xs">
              <p className="font-semibold text-[#0F1D3A] text-sm">
                Pledge Details ({girviSummary.girvi.pledgeNumber})
              </p>
              <div className="flex justify-between text-slate-600">
                <span>Item</span>
                <span className="font-medium text-slate-800">
                  {girviSummary.girvi.itemType} ({girviSummary.girvi.metalType}{' '}
                  {girviSummary.girvi.purity})
                </span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Gross / Net Weight</span>
                <span className="tabular-nums text-slate-800">
                  {formatWeight(girviSummary.girvi.grossWeight)} /{' '}
                  {formatWeight(girviSummary.girvi.netWeight)}
                </span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Sanctioned Loan</span>
                <span className="tabular-nums text-slate-800">
                  {formatINR(girviSummary.girvi.loanAmount)}
                </span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Pending Principal</span>
                <span className="tabular-nums font-semibold text-[#0F1D3A]">
                  {formatINR(girviSummary.pendingPrincipal)}
                </span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>
                  Outstanding Interest ({girviSummary.completedMonths} mo @{' '}
                  {girviSummary.girvi.monthlyInterestRate}%/mo)
                </span>
                <span className="tabular-nums font-semibold text-amber-700">
                  {formatINR(girviSummary.outstandingInterest)}
                </span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Due Date</span>
                <span className="tabular-nums">{formatDate(girviSummary.girvi.dueDate)}</span>
              </div>
            </div>
          )}

          <div className="pt-4 border-t border-slate-100 flex items-end justify-between text-xs text-slate-400">
            <span>Generated by {settings.shopName}</span>
            <div className="text-right">
              <div className="w-32 border-b border-slate-300 mb-1 h-6" />
              <span>Authorized Signatory</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
