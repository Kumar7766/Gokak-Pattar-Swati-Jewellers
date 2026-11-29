import { useEffect, useMemo, useState } from 'react';
import { Printer } from 'lucide-react';
import { InterestPaymentForm } from '@/src/components/payments/InterestPaymentForm';
import { PaymentForm } from '@/src/components/payments/PaymentForm';
import { PaginationControls } from '@/src/components/shared/PaginationControls';
import { PaymentReceipt } from '@/src/components/shared/PaymentReceipt';
import { SearchInput } from '@/src/components/shared/SearchInput';
import { useGirviStore } from '@/src/hooks/useGirviStore';
import { usePagination } from '@/src/hooks/usePagination';
import type { PaymentTransaction } from '@/src/types';
import { formatDate, formatINR } from '@/src/utils/formatters';

export function PaymentsPage() {
  const {
    paymentPrefill,
    payments,
    customers,
    girviAccounts,
    girviSummaries,
  } = useGirviStore();

  const [activeTab, setActiveTab] = useState<'principal' | 'interest'>(
    paymentPrefill?.tab || 'principal'
  );
  const [historyFilter, setHistoryFilter] = useState<'All' | 'Principal' | 'Interest'>('All');
  const [search, setSearch] = useState('');
  const [previewReceipt, setPreviewReceipt] = useState<PaymentTransaction | null>(null);

  useEffect(() => {
    if (paymentPrefill?.tab) {
      setActiveTab(paymentPrefill.tab);
    }
  }, [paymentPrefill]);

  const customerMap = useMemo(
    () => new Map(customers.map((c) => [c.id, c])),
    [customers]
  );
  const girviMap = useMemo(
    () => new Map(girviAccounts.map((g) => [g.id, g])),
    [girviAccounts]
  );

  const filteredHistory = useMemo(() => {
    const q = search.trim().toLowerCase();
    return payments
      .filter((p) => {
        if (historyFilter !== 'All' && p.type !== historyFilter) return false;
        if (!q) return true;
        const cust = customerMap.get(p.customerId);
        const grv = girviMap.get(p.girviId);
        return (
          p.receiptNumber.toLowerCase().includes(q) ||
          (cust?.name.toLowerCase().includes(q) ?? false) ||
          (grv?.pledgeNumber.toLowerCase().includes(q) ?? false) ||
          (p.transactionId?.toLowerCase().includes(q) ?? false)
        );
      })
      .sort((a, b) => b.paymentDate.localeCompare(a.paymentDate));
  }, [payments, historyFilter, search, customerMap, girviMap]);

  const { page, totalPages, totalItems, pageSize, paginatedItems, nextPage, prevPage } =
    usePagination(filteredHistory, 8);

  const previewCustomer = previewReceipt
    ? customerMap.get(previewReceipt.customerId) || null
    : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-[#0F1D3A]">
            Payments &amp; Interest Settlement
          </h2>
          <p className="text-sm text-slate-500">
            Record principal repayments (oldest-first) and simple interest separately
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200/80 self-start">
          <button
            type="button"
            onClick={() => setActiveTab('principal')}
            className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'principal'
                ? 'bg-[#0F1D3A] text-white'
                : 'text-slate-600 hover:text-[#0F1D3A]'
            }`}
          >
            Principal Payment
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('interest')}
            className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'interest'
                ? 'bg-[#B8860B] text-white'
                : 'text-slate-600 hover:text-[#0F1D3A]'
            }`}
          >
            Interest Payment
          </button>
        </div>
      </div>

      {activeTab === 'principal' ? (
        <PaymentForm
          initialCustomerId={paymentPrefill?.customerId}
          initialGirviId={paymentPrefill?.girviId}
        />
      ) : (
        <InterestPaymentForm
          initialCustomerId={paymentPrefill?.customerId}
          initialGirviId={paymentPrefill?.girviId}
        />
      )}

      {/* Payment History */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <h3 className="text-sm font-semibold text-[#0F1D3A]">Payment History</h3>
            <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(['All', 'Principal', 'Interest'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setHistoryFilter(t)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md ${
                    historyFilter === t
                      ? 'bg-white text-[#0F1D3A] shadow-xs'
                      : 'text-slate-600'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search receipt #, customer, pledge #..."
            className="w-full sm:w-72"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
              <tr>
                <th className="py-3 px-4">Receipt #</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Pledge #</th>
                <th className="py-3 px-4">Ledger</th>
                <th className="py-3 px-4">Mode</th>
                <th className="py-3 px-4 text-right">Amount</th>
                <th className="py-3 px-4 text-right">Receipt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paginatedItems.map((p) => {
                const cust = customerMap.get(p.customerId);
                const grv = girviMap.get(p.girviId);
                return (
                  <tr key={p.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-mono text-xs text-slate-800">
                      {p.receiptNumber}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 tabular-nums">
                      {formatDate(p.paymentDate)}
                    </td>
                    <td className="py-3 px-4 text-sm font-medium text-slate-900">
                      {cust?.name || 'Customer'}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-[#0F1D3A]">
                      {grv?.pledgeNumber || '—'}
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
                      {p.onlineChannel ? ` · ${p.onlineChannel}` : ''}
                    </td>
                    <td className="py-3 px-4 text-right font-semibold tabular-nums text-emerald-700">
                      {formatINR(p.amount)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => setPreviewReceipt(p)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 text-xs text-slate-700 hover:border-[#0F1D3A]"
                      >
                        <Printer className="w-3 h-3" />
                        Print
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <PaginationControls
          page={page}
          totalPages={totalPages}
          totalItems={totalItems}
          pageSize={pageSize}
          onPrev={prevPage}
          onNext={nextPage}
        />
      </div>

      {previewReceipt && previewCustomer && (
        <PaymentReceipt
          open={Boolean(previewReceipt)}
          onClose={() => setPreviewReceipt(null)}
          title={`${previewReceipt.type} Payment Receipt`}
          customer={previewCustomer}
          payment={previewReceipt}
          girviSummary={girviSummaries.find((g) => g.girvi.id === previewReceipt.girviId)}
        />
      )}
    </div>
  );
}
