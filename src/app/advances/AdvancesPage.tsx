import { useMemo, useState } from 'react';
import { Wallet } from 'lucide-react';
import { AdvancePaymentForm } from '@/src/components/payments/AdvancePaymentForm';
import { DashboardCard } from '@/src/components/shared/DashboardCard';
import { SearchInput } from '@/src/components/shared/SearchInput';
import { StatusBadge } from '@/src/components/shared/StatusBadge';
import { useGirviStore } from '@/src/hooks/useGirviStore';
import { formatDate, formatINR, formatPhone } from '@/src/utils/formatters';

export function AdvancesPage() {
  const {
    customerSummaries,
    advances,
    customers,
    girviAccounts,
    selectedCustomerId,
    navigate,
  } = useGirviStore();

  const [search, setSearch] = useState('');

  const customerMap = useMemo(
    () => new Map(customers.map((c) => [c.id, c])),
    [customers]
  );
  const girviMap = useMemo(
    () => new Map(girviAccounts.map((g) => [g.id, g])),
    [girviAccounts]
  );

  const totalDeposits = useMemo(
    () => advances.filter((a) => a.type === 'Deposit').reduce((s, a) => s + a.amount, 0),
    [advances]
  );
  const totalAdjusted = useMemo(
    () => advances.filter((a) => a.type === 'Adjustment').reduce((s, a) => s + a.amount, 0),
    [advances]
  );
  const totalRemainingAdvance = useMemo(
    () => customerSummaries.reduce((s, c) => s + c.remainingAdvance, 0),
    [customerSummaries]
  );

  const customersWithAdvance = useMemo(
    () =>
      customerSummaries
        .filter((c) => c.remainingAdvance > 0)
        .sort((a, b) => b.remainingAdvance - a.remainingAdvance),
    [customerSummaries]
  );

  const filteredAdvances = useMemo(() => {
    const q = search.trim().toLowerCase();
    return advances
      .filter((a) => {
        if (!q) return true;
        const cust = customerMap.get(a.customerId);
        return (
          a.receiptNumber.toLowerCase().includes(q) ||
          (cust?.name.toLowerCase().includes(q) ?? false) ||
          (a.notes?.toLowerCase().includes(q) ?? false)
        );
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [advances, search, customerMap]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-[#0F1D3A]">Advance Payment Management</h2>
        <p className="text-sm text-slate-500">
          Track customer advance deposits and automatic adjustments against new Girvi pledges
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <DashboardCard
          title="Total Advances Collected"
          value={formatINR(totalDeposits)}
          icon={Wallet}
        />
        <DashboardCard
          title="Adjusted Against Girvi"
          value={formatINR(totalAdjusted)}
          icon={Wallet}
          tone="gold"
        />
        <DashboardCard
          title="Remaining Customer Advance"
          value={formatINR(totalRemainingAdvance)}
          subtitle={`${customersWithAdvance.length} customers with balance`}
          icon={Wallet}
          tone="success"
        />
      </div>

      <AdvancePaymentForm initialCustomerId={selectedCustomerId || undefined} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Customer Advance Balances */}
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h3 className="text-sm font-semibold text-[#0F1D3A]">
              Customer Advance Balances
            </h3>
          </div>
          {customersWithAdvance.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500">
              No remaining customer advance balances.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {customersWithAdvance.map((c) => (
                <button
                  key={c.customer.id}
                  type="button"
                  onClick={() =>
                    navigate('customer-detail', { customerId: c.customer.id })
                  }
                  className="w-full px-5 py-3.5 text-left hover:bg-slate-50 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">
                      {c.customer.name}
                    </p>
                    <p className="text-xs font-mono text-slate-500">
                      {formatPhone(c.customer.phone)}
                    </p>
                  </div>
                  <span className="text-sm font-bold text-emerald-700 tabular-nums shrink-0">
                    {formatINR(c.remainingAdvance)}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Advance & Adjustment History */}
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h3 className="text-sm font-semibold text-[#0F1D3A]">
              Advance &amp; Adjustment History
            </h3>
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Search receipt or customer..."
              className="w-full sm:w-64"
            />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="py-3 px-4">Receipt #</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Details</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredAdvances.map((a) => {
                  const cust = customerMap.get(a.customerId);
                  const grv = a.girviId ? girviMap.get(a.girviId) : undefined;
                  return (
                    <tr key={a.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-mono text-xs text-slate-800">
                        {a.receiptNumber}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 tabular-nums">
                        {formatDate(a.date)}
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-900">
                        {cust?.name || 'Customer'}
                      </td>
                      <td className="py-3 px-4">
                        <StatusBadge status={a.type} />
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600">
                        {grv ? `${grv.pledgeNumber} · ` : ''}
                        {a.notes || a.paymentMode}
                      </td>
                      <td className="py-3 px-4 text-right font-semibold tabular-nums text-slate-900">
                        {formatINR(a.amount)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
