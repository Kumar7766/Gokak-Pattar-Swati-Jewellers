import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Coins,
  IndianRupee,
  MessageCircle,
  Pencil,
  Percent,
  Printer,
  Trash2,
} from 'lucide-react';
import { GirviFormModal } from '@/src/components/girvi/GirviFormModal';
import { ConfirmationDialog } from '@/src/components/shared/ConfirmationDialog';
import { EmptyState } from '@/src/components/shared/EmptyState';
import { InterestSummary } from '@/src/components/shared/InterestSummary';
import { PaymentReceipt } from '@/src/components/shared/PaymentReceipt';
import { StatusBadge } from '@/src/components/shared/StatusBadge';
import { useGirviStore } from '@/src/hooks/useGirviStore';
import { getWhatsAppGirviUrl } from '@/src/utils/communications';
import { formatDate, formatINR, formatPhone, formatWeight } from '@/src/utils/formatters';

export function GirviDetailPage() {
  const {
    selectedGirviId,
    girviSummaries,
    customers,
    payments,
    settings,
    navigate,
    deleteGirvi,
  } = useGirviStore();

  const [editOpen, setEditOpen] = useState(false);
  const [receiptOpen, setReceiptOpen] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  const summary = useMemo(
    () => girviSummaries.find((g) => g.girvi.id === selectedGirviId) || null,
    [girviSummaries, selectedGirviId]
  );

  const customer = useMemo(
    () =>
      summary
        ? customers.find((c) => c.id === summary.girvi.customerId) || null
        : null,
    [summary, customers]
  );

  const girviPayments = useMemo(
    () =>
      payments
        .filter((p) => p.girviId === selectedGirviId)
        .sort((a, b) => b.paymentDate.localeCompare(a.paymentDate)),
    [payments, selectedGirviId]
  );

  if (!summary || !customer) {
    return (
      <EmptyState
        icon={Coins}
        title="Girvi account not found"
        description="Select a Girvi pledge from the Girvi Management list to inspect full details."
        actionLabel="Back to Girvi List"
        onAction={() => navigate('girvi')}
      />
    );
  }

  const { girvi } = summary;

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => navigate('girvi')}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-[#0F1D3A] self-start"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Girvi Accounts
        </button>

        <div className="flex flex-wrap items-center gap-2">
          {summary.pendingPrincipal > 0 && (
            <button
              type="button"
              onClick={() =>
                navigate('payments', {
                  paymentPrefill: {
                    customerId: customer.id,
                    girviId: girvi.id,
                    tab: 'principal',
                  },
                })
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#0F1D3A] text-white text-xs font-medium rounded-lg hover:bg-[#172B54] whitespace-nowrap shrink-0"
            >
              <IndianRupee className="w-3.5 h-3.5" />
              Receive Payment
            </button>
          )}
          {summary.outstandingInterest > 0 && (
            <button
              type="button"
              onClick={() =>
                navigate('payments', {
                  paymentPrefill: {
                    customerId: customer.id,
                    girviId: girvi.id,
                    tab: 'interest',
                  },
                })
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#B8860B] text-white text-xs font-medium rounded-lg hover:bg-[#9C7216] whitespace-nowrap shrink-0"
            >
              <Percent className="w-3.5 h-3.5" />
              Receive Interest
            </button>
          )}
          <button
            type="button"
            onClick={() => setReceiptOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-slate-200 text-slate-700 text-xs font-medium rounded-lg hover:border-[#0F1D3A] whitespace-nowrap shrink-0"
          >
            <Printer className="w-3.5 h-3.5" />
            Print Girvi Receipt
          </button>
          <a
            href={getWhatsAppGirviUrl(summary, customer.name, customer.phone, settings)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 text-white text-xs font-medium rounded-lg hover:bg-emerald-700 whitespace-nowrap shrink-0"
          >
            <MessageCircle className="w-3.5 h-3.5" />
            Share on WhatsApp
          </a>
          <button
            type="button"
            onClick={() => setEditOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-slate-200 text-slate-700 text-xs font-medium rounded-lg hover:border-[#0F1D3A] whitespace-nowrap shrink-0"
          >
            <Pencil className="w-3.5 h-3.5" />
            Edit
          </button>
          <button
            type="button"
            onClick={() => setConfirmDeleteOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-red-200 text-red-600 text-xs font-medium rounded-lg hover:bg-red-50 whitespace-nowrap shrink-0"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Delete
          </button>
        </div>
      </div>

      {/* Main Split: Item Details + Photo & Financial Metrics */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Item & Customer Card */}
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="p-5 sm:p-6 border-b border-slate-100 flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-3">
                <h2 className="text-xl font-mono font-bold text-[#0F1D3A]">
                  {girvi.pledgeNumber}
                </h2>
                <StatusBadge status={summary.effectiveStatus} />
              </div>
              <p className="mt-1 text-sm text-slate-600">
                Pledged on <span className="tabular-nums">{formatDate(girvi.pledgeDate)}</span> ·
                Due <span className="tabular-nums font-medium">{formatDate(girvi.dueDate)}</span>
                {summary.overdueDays > 0 && (
                  <span className="text-red-600 font-medium">
                    {' '}
                    ({summary.overdueDays} days overdue)
                  </span>
                )}
              </p>
            </div>

            <button
              type="button"
              onClick={() => navigate('customer-detail', { customerId: customer.id })}
              className="text-left p-3 rounded-lg bg-slate-50 border border-slate-200 hover:border-[#0F1D3A] transition-colors"
            >
              <p className="text-[11px] text-slate-500">Customer Account</p>
              <p className="text-sm font-semibold text-[#0F1D3A]">{customer.name}</p>
              <p className="text-xs font-mono text-slate-600">{formatPhone(customer.phone)}</p>
            </button>
          </div>

          <div className="p-5 sm:p-6 grid grid-cols-1 md:grid-cols-5 gap-6">
            {/* Item Photo */}
            <div className="md:col-span-2">
              {girvi.itemPhotoUrl && !imgFailed ? (
                <div className="aspect-[4/3] rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                  <img
                    src={girvi.itemPhotoUrl}
                    alt={girvi.itemType}
                    referrerPolicy="no-referrer"
                    onError={() => setImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                </div>
              ) : (
                <div className="aspect-[4/3] rounded-xl border border-slate-200 bg-gradient-to-br from-[#FBF5E6] to-slate-100 flex flex-col items-center justify-center p-4 text-center">
                  <Coins className="w-8 h-8 text-[#B8860B]" />
                  <p className="mt-2 text-xs font-medium text-slate-700">{girvi.itemType}</p>
                  <p className="text-[11px] text-slate-500">
                    {girvi.metalType} · {girvi.purity}
                  </p>
                </div>
              )}
            </div>

            {/* Item Specs */}
            <div className="md:col-span-3 space-y-4">
              <div>
                <h3 className="text-base font-semibold text-slate-900">{girvi.itemType}</h3>
                <p className="mt-1 text-sm text-slate-600">{girvi.itemDescription}</p>
              </div>

              <dl className="grid grid-cols-2 gap-3 text-xs pt-3 border-t border-slate-100">
                <div>
                  <dt className="text-slate-500">Metal &amp; Purity</dt>
                  <dd className="mt-0.5 font-semibold text-slate-900">
                    {girvi.metalType} · {girvi.purity}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Gross / Net Weight</dt>
                  <dd className="mt-0.5 font-semibold text-slate-900 tabular-nums">
                    {formatWeight(girvi.grossWeight)} / {formatWeight(girvi.netWeight)}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Appraised Rate / Gram</dt>
                  <dd className="mt-0.5 font-semibold text-slate-900 tabular-nums">
                    {formatINR(girvi.ratePerGram)}/g
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Estimated Item Value</dt>
                  <dd className="mt-0.5 font-semibold text-[#9C7216] tabular-nums">
                    {formatINR(girvi.estimatedValue)}
                  </dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-slate-500">Identifying Marks</dt>
                  <dd className="mt-0.5 font-medium text-slate-800">
                    {girvi.identifyingMarks}
                  </dd>
                </div>
                {girvi.notes && (
                  <div className="col-span-2">
                    <dt className="text-slate-500">Notes / Vault Location</dt>
                    <dd className="mt-0.5 text-slate-700">{girvi.notes}</dd>
                  </div>
                )}
              </dl>
            </div>
          </div>
        </div>

        {/* Right: Loan & Principal Ledger */}
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <h3 className="text-sm font-semibold text-[#0F1D3A] pb-2 border-b border-slate-100">
              Principal Account Balance
            </h3>
            <dl className="space-y-2.5 text-sm">
              <div className="flex justify-between">
                <dt className="text-slate-600">Loan Amount</dt>
                <dd className="font-semibold text-slate-900 tabular-nums">
                  {formatINR(girvi.loanAmount)}
                </dd>
              </div>
              {girvi.advanceAdjustedAmount > 0 && (
                <div className="flex justify-between text-xs text-emerald-700">
                  <dt>Advance Adjusted on Creation</dt>
                  <dd className="font-medium tabular-nums">
                    {formatINR(girvi.advanceAdjustedAmount)}
                  </dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-slate-600">Principal Received</dt>
                <dd className="font-semibold text-emerald-700 tabular-nums">
                  {formatINR(summary.principalPaid)}
                </dd>
              </div>
              <div className="flex justify-between pt-2 border-t border-slate-100">
                <dt className="font-semibold text-[#0F1D3A]">Pending Principal</dt>
                <dd className="font-bold text-[#0F1D3A] tabular-nums">
                  {formatINR(summary.pendingPrincipal)}
                </dd>
              </div>
            </dl>
            <div className="pt-3 border-t border-slate-200 flex justify-between items-baseline">
              <span className="text-xs font-medium text-slate-600">
                Total Net Payable (Prin + Int)
              </span>
              <span className="text-lg font-bold text-[#0F1D3A] tabular-nums">
                {formatINR(summary.totalDue)}
              </span>
            </div>
          </div>

          <InterestSummary summary={summary} />
        </div>
      </div>

      {/* Payment History Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-[#0F1D3A]">
            Transaction History ({girviPayments.length})
          </h3>
          <span className="text-xs text-slate-500">
            Principal &amp; Interest ledgers tracked separately
          </span>
        </div>

        {girviPayments.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No principal or interest payments recorded for this Girvi yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="py-3 px-4">Receipt #</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Ledger Type</th>
                  <th className="py-3 px-4">Mode</th>
                  <th className="py-3 px-4">UTR / Notes</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {girviPayments.map((p) => (
                  <tr key={p.id}>
                    <td className="py-3 px-4 font-mono text-xs text-slate-800">
                      {p.receiptNumber}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 tabular-nums">
                      {formatDate(p.paymentDate)}
                    </td>
                    <td className="py-3 px-4 text-xs font-semibold">
                      <span
                        className={
                          p.type === 'Principal' ? 'text-[#0F1D3A]' : 'text-amber-700'
                        }
                      >
                        {p.type}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-700">
                      {p.paymentMode}
                      {p.onlineChannel ? ` (${p.onlineChannel})` : ''}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-500">
                      {p.transactionId ? `${p.transactionId} · ` : ''}
                      {p.notes || '—'}
                    </td>
                    <td className="py-3 px-4 text-right font-semibold tabular-nums text-emerald-700">
                      {formatINR(p.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <GirviFormModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        editingGirvi={girvi}
      />

      <PaymentReceipt
        open={receiptOpen}
        onClose={() => setReceiptOpen(false)}
        title="Girvi Pledge Receipt"
        customer={customer}
        girviSummary={summary}
      />

      <ConfirmationDialog
        open={confirmDeleteOpen}
        title="Delete Girvi Account?"
        description={`Are you sure you want to delete ${girvi.pledgeNumber}? This action removes the pledge and all linked payment transactions.`}
        confirmLabel="Delete Girvi"
        onConfirm={async () => {
          await deleteGirvi(girvi.id);
          setConfirmDeleteOpen(false);
          navigate('girvi');
        }}
        onCancel={() => setConfirmDeleteOpen(false)}
      />
    </div>
  );
}
