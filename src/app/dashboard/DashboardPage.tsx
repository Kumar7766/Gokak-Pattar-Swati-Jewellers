import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Coins,
  IndianRupee,
  Percent,
  Plus,
  Users,
  Wallet,
} from 'lucide-react';
import { CustomerFormModal } from '@/src/components/customers/CustomerFormModal';
import { MonthlyCashflowChart } from '@/src/components/dashboard/MonthlyCashflowChart';
import { SmartAssistantPanel } from '@/src/components/dashboard/SmartAssistantPanel';
import { GirviFormModal } from '@/src/components/girvi/GirviFormModal';
import { DashboardCard } from '@/src/components/shared/DashboardCard';
import { DateRangeFilter } from '@/src/components/shared/DateRangeFilter';
import { StatusBadge } from '@/src/components/shared/StatusBadge';
import { useGirviStore } from '@/src/hooks/useGirviStore';
import type { DateRangeValue } from '@/src/types';
import { formatDate, formatINR, formatPhone } from '@/src/utils/formatters';

function inDateRange(dateStr: string, range: DateRangeValue): boolean {
  if (range.preset === 'all') return true;
  if (range.from && dateStr < range.from) return false;
  if (range.to && dateStr > range.to) return false;
  return true;
}

export function DashboardPage() {
  const {
    customers,
    girviAccounts,
    girviSummaries,
    customerSummaries,
    payments,
    navigate,
  } = useGirviStore();

  const [dateRange, setDateRange] = useState<DateRangeValue>({
    preset: 'all',
    from: '',
    to: '',
  });
  const [customerModalOpen, setCustomerModalOpen] = useState(false);
  const [girviModalOpen, setGirviModalOpen] = useState(false);

  const customerMap = useMemo(
    () => new Map(customers.map((c) => [c.id, c])),
    [customers]
  );

  const filteredGirviSummaries = useMemo(
    () => girviSummaries.filter((g) => inDateRange(g.girvi.pledgeDate, dateRange)),
    [girviSummaries, dateRange]
  );

  const filteredPayments = useMemo(
    () => payments.filter((p) => inDateRange(p.paymentDate, dateRange)),
    [payments, dateRange]
  );

  const metrics = useMemo(() => {
    const totalLoanAmount = filteredGirviSummaries.reduce(
      (s, g) => s + g.girvi.loanAmount,
      0
    );
    const totalAmountReceived = filteredPayments.reduce((s, p) => s + p.amount, 0);
    const totalPendingPrincipal = filteredGirviSummaries.reduce(
      (s, g) => s + g.pendingPrincipal,
      0
    );
    const totalOutstandingInterest = filteredGirviSummaries.reduce(
      (s, g) => s + g.outstandingInterest,
      0
    );
    const overdueCount = filteredGirviSummaries.filter(
      (g) => g.effectiveStatus === 'Overdue'
    ).length;

    return {
      totalCustomers: customers.length,
      totalGirviAccounts: filteredGirviSummaries.length,
      totalLoanAmount,
      totalAmountReceived,
      totalPendingPrincipal,
      totalOutstandingInterest,
      overdueCount,
    };
  }, [customers.length, filteredGirviSummaries, filteredPayments]);

  const recentGirvis = useMemo(
    () =>
      [...filteredGirviSummaries]
        .sort((a, b) => b.girvi.pledgeDate.localeCompare(a.girvi.pledgeDate))
        .slice(0, 5),
    [filteredGirviSummaries]
  );

  const recentPayments = useMemo(
    () =>
      [...filteredPayments]
        .sort((a, b) => b.paymentDate.localeCompare(a.paymentDate))
        .slice(0, 5),
    [filteredPayments]
  );

  const pendingAccounts = useMemo(
    () =>
      filteredGirviSummaries
        .filter((g) => g.pendingPrincipal > 0)
        .sort((a, b) => a.girvi.dueDate.localeCompare(b.girvi.dueDate))
        .slice(0, 5),
    [filteredGirviSummaries]
  );

  const overdueCustomers = useMemo(
    () =>
      customerSummaries
        .filter((c) => c.overdueGirviCount > 0)
        .sort((a, b) => b.totalPendingPrincipal - a.totalPendingPrincipal),
    [customerSummaries]
  );

  return (
    <div className="space-y-6">
      {/* Top Action & Date Filter Row */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setCustomerModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-slate-200 text-[#0F1D3A] text-xs font-semibold rounded-lg hover:border-[#0F1D3A] whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            Add New Customer
          </button>
          <button
            type="button"
            onClick={() => setGirviModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#0F1D3A] text-white text-xs font-semibold rounded-lg hover:bg-[#172B54] whitespace-nowrap shrink-0"
          >
            <Coins className="w-3.5 h-3.5" />
            Create Girvi
          </button>
          <button
            type="button"
            onClick={() =>
              navigate('payments', { paymentPrefill: { tab: 'principal' } })
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#B8860B] text-white text-xs font-semibold rounded-lg hover:bg-[#9C7216] whitespace-nowrap shrink-0"
          >
            <IndianRupee className="w-3.5 h-3.5" />
            Receive Payment
          </button>
          <button
            type="button"
            onClick={() => navigate('advances')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-slate-200 text-slate-700 text-xs font-semibold rounded-lg hover:border-[#0F1D3A] whitespace-nowrap shrink-0"
          >
            <Wallet className="w-3.5 h-3.5" />
            Receive Advance
          </button>
        </div>

        <DateRangeFilter value={dateRange} onChange={setDateRange} />
      </div>

      {/* 7 Financial Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <DashboardCard
          title="Total Customers"
          value={metrics.totalCustomers}
          subtitle="Registered accounts"
          icon={Users}
          onClick={() => navigate('customers')}
        />
        <DashboardCard
          title="Total Girvi Accounts"
          value={metrics.totalGirviAccounts}
          subtitle="Gold & silver pledges"
          icon={Coins}
          onClick={() => navigate('girvi')}
        />
        <DashboardCard
          title="Total Loan Amount"
          value={formatINR(metrics.totalLoanAmount)}
          subtitle="Sanctioned principal"
          icon={IndianRupee}
        />
        <DashboardCard
          title="Total Amount Received"
          value={formatINR(metrics.totalAmountReceived)}
          subtitle="Principal & interest"
          icon={IndianRupee}
          tone="success"
          onClick={() => navigate('payments')}
        />
        <DashboardCard
          title="Total Pending Principal"
          value={formatINR(metrics.totalPendingPrincipal)}
          subtitle="Active portfolio balance"
          icon={Coins}
          tone="gold"
          onClick={() => navigate('girvi')}
        />
        <DashboardCard
          title="Outstanding Interest"
          value={formatINR(metrics.totalOutstandingInterest)}
          subtitle="Completed months due"
          icon={Percent}
          tone={metrics.totalOutstandingInterest > 0 ? 'warning' : 'default'}
          onClick={() =>
            navigate('payments', { paymentPrefill: { tab: 'interest' } })
          }
        />
        <DashboardCard
          title="Overdue Accounts"
          value={metrics.overdueCount}
          subtitle="Past due date"
          icon={AlertTriangle}
          tone={metrics.overdueCount > 0 ? 'danger' : 'default'}
          onClick={() => navigate('reports')}
        />
      </div>

      {/* Monthly Chart */}
      <MonthlyCashflowChart
        girviAccounts={girviAccounts.filter((g) => inDateRange(g.pledgeDate, dateRange))}
        payments={filteredPayments}
      />

      {/* Smart Business Assistant */}
      <SmartAssistantPanel />

      {/* 4 Operational Lists */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Girvi Transactions */}
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#0F1D3A]">
              Recent Girvi Transactions
            </h3>
            <button
              type="button"
              onClick={() => navigate('girvi')}
              className="text-xs font-medium text-[#9C7216] hover:underline"
            >
              View All
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {recentGirvis.map((g) => {
              const cust = customerMap.get(g.girvi.customerId);
              return (
                <button
                  key={g.girvi.id}
                  type="button"
                  onClick={() => navigate('girvi-detail', { girviId: g.girvi.id })}
                  className="w-full px-5 py-3 text-left hover:bg-slate-50 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">
                      {cust?.name || 'Customer'} ·{' '}
                      <span className="font-mono text-xs text-[#0F1D3A]">
                        {g.girvi.pledgeNumber}
                      </span>
                    </p>
                    <p className="text-xs text-slate-500 truncate">
                      {g.girvi.itemType} · {formatDate(g.girvi.pledgeDate)}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-semibold tabular-nums text-slate-900">
                      {formatINR(g.girvi.loanAmount)}
                    </p>
                    <StatusBadge status={g.effectiveStatus} />
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Recent Payment Activity */}
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#0F1D3A]">
              Recent Payment Activity
            </h3>
            <button
              type="button"
              onClick={() => navigate('payments')}
              className="text-xs font-medium text-[#9C7216] hover:underline"
            >
              View All
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {recentPayments.map((p) => {
              const cust = customerMap.get(p.customerId);
              return (
                <div
                  key={p.id}
                  className="px-5 py-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">
                      {cust?.name || 'Customer'} ·{' '}
                      <span className="text-xs font-mono text-slate-500">
                        {p.receiptNumber}
                      </span>
                    </p>
                    <p className="text-xs text-slate-500">
                      {p.type} · {p.paymentMode}
                      {p.onlineChannel ? ` (${p.onlineChannel})` : ''} ·{' '}
                      {formatDate(p.paymentDate)}
                    </p>
                  </div>
                  <span className="text-sm font-semibold tabular-nums text-emerald-700 shrink-0">
                    {formatINR(p.amount)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Pending Payment List */}
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#0F1D3A]">
              Pending Payment List
            </h3>
            <button
              type="button"
              onClick={() => navigate('payments')}
              className="text-xs font-medium text-[#9C7216] hover:underline"
            >
              Receive Payment
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {pendingAccounts.map((g) => {
              const cust = customerMap.get(g.girvi.customerId);
              return (
                <div
                  key={g.girvi.id}
                  className="px-5 py-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <button
                      type="button"
                      onClick={() => navigate('girvi-detail', { girviId: g.girvi.id })}
                      className="text-sm font-medium text-[#0F1D3A] hover:underline truncate block"
                    >
                      {cust?.name || 'Customer'} ({g.girvi.pledgeNumber})
                    </button>
                    <p className="text-xs text-slate-500 tabular-nums">
                      Due {formatDate(g.girvi.dueDate)} · Int {formatINR(g.outstandingInterest)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-sm font-semibold tabular-nums text-slate-900">
                      {formatINR(g.pendingPrincipal)}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        navigate('payments', {
                          paymentPrefill: {
                            customerId: g.girvi.customerId,
                            girviId: g.girvi.id,
                          },
                        })
                      }
                      className="px-2.5 py-1 bg-[#0F1D3A] text-white text-xs font-medium rounded-md hover:bg-[#172B54]"
                    >
                      Pay
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Overdue Customer List */}
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-red-700">
              Overdue Customer List ({overdueCustomers.length})
            </h3>
            <button
              type="button"
              onClick={() => navigate('reports')}
              className="text-xs font-medium text-[#0F1D3A] hover:underline"
            >
              Full Report
            </button>
          </div>
          {overdueCustomers.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500">
              No overdue customer accounts.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {overdueCustomers.map((c) => (
                <button
                  key={c.customer.id}
                  type="button"
                  onClick={() =>
                    navigate('customer-detail', { customerId: c.customer.id })
                  }
                  className="w-full px-5 py-3 text-left hover:bg-red-50/40 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">
                      {c.customer.name}
                    </p>
                    <p className="text-xs font-mono text-slate-500">
                      {formatPhone(c.customer.phone)} · {c.overdueGirviCount} overdue
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-bold text-red-700 tabular-nums">
                      {formatINR(c.totalPendingPrincipal + c.totalOutstandingInterest)}
                    </p>
                    <p className="text-[11px] text-slate-500">Principal + Interest</p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <CustomerFormModal
        open={customerModalOpen}
        onClose={() => setCustomerModalOpen(false)}
      />
      <GirviFormModal
        open={girviModalOpen}
        onClose={() => setGirviModalOpen(false)}
      />
    </div>
  );
}
