import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Coins,
  Download,
  FileDown,
  IndianRupee,
  Percent,
  Printer,
} from 'lucide-react';
import { ReportChart } from '@/src/components/reports/ReportChart';
import { DashboardCard } from '@/src/components/shared/DashboardCard';
import { DateRangeFilter } from '@/src/components/shared/DateRangeFilter';
import { StatusBadge } from '@/src/components/shared/StatusBadge';
import { useGirviStore } from '@/src/hooks/useGirviStore';
import type { DateRangeValue, MetalType } from '@/src/types';
import { downloadCSV } from '@/src/utils/export';
import { formatDate, formatINR, formatPhone } from '@/src/utils/formatters';

export function ReportsPage() {
  const { customers, girviSummaries, payments, navigate } = useGirviStore();

  const [dateRange, setDateRange] = useState<DateRangeValue>({
    preset: 'all',
    from: '',
    to: '',
  });
  const [pledgeMonth, setPledgeMonth] = useState('');
  const [paymentStatus, setPaymentStatus] = useState<
    'All' | 'Active' | 'Overdue' | 'Paid'
  >('All');
  const [customerId, setCustomerId] = useState('');
  const [metalType, setMetalType] = useState<'All' | MetalType>('All');
  const [reportTab, setReportTab] = useState<
    'customer-pending' | 'overdue' | 'paid-unpaid'
  >('customer-pending');

  const customerMap = useMemo(
    () => new Map(customers.map((c) => [c.id, c])),
    [customers]
  );

  const filteredGirvis = useMemo(() => {
    return girviSummaries.filter((g) => {
      if (dateRange.preset !== 'all') {
        if (dateRange.from && g.girvi.pledgeDate < dateRange.from) return false;
        if (dateRange.to && g.girvi.pledgeDate > dateRange.to) return false;
      }
      if (pledgeMonth && !g.girvi.pledgeDate.startsWith(pledgeMonth)) return false;
      if (customerId && g.girvi.customerId !== customerId) return false;
      if (metalType !== 'All' && g.girvi.metalType !== metalType) return false;
      if (paymentStatus === 'Paid' && g.effectiveStatus !== 'Closed') return false;
      if (paymentStatus === 'Active' && g.effectiveStatus !== 'Active') return false;
      if (paymentStatus === 'Overdue' && g.effectiveStatus !== 'Overdue') return false;
      return true;
    });
  }, [girviSummaries, dateRange, pledgeMonth, customerId, metalType, paymentStatus]);

  const filteredGirviIds = useMemo(
    () => new Set(filteredGirvis.map((g) => g.girvi.id)),
    [filteredGirvis]
  );

  const filteredPayments = useMemo(
    () =>
      payments.filter((p) => {
        if (!filteredGirviIds.has(p.girviId)) return false;
        if (dateRange.preset !== 'all') {
          if (dateRange.from && p.paymentDate < dateRange.from) return false;
          if (dateRange.to && p.paymentDate > dateRange.to) return false;
        }
        return true;
      }),
    [payments, filteredGirviIds, dateRange]
  );

  const totals = useMemo(() => {
    return {
      accounts: filteredGirvis.length,
      loanAmount: filteredGirvis.reduce((s, g) => s + g.girvi.loanAmount, 0),
      received: filteredGirvis.reduce(
        (s, g) => s + g.principalPaid + g.interestPaid,
        0
      ),
      pending: filteredGirvis.reduce((s, g) => s + g.pendingPrincipal, 0),
      interestDue: filteredGirvis.reduce((s, g) => s + g.outstandingInterest, 0),
    };
  }, [filteredGirvis]);

  const customerWisePending = useMemo(() => {
    const map = new Map<
      string,
      {
        customerId: string;
        name: string;
        phone: string;
        accounts: number;
        loan: number;
        pendingPrincipal: number;
        interestDue: number;
      }
    >();
    for (const g of filteredGirvis) {
      if (g.pendingPrincipal <= 0 && g.outstandingInterest <= 0) continue;
      const c = customerMap.get(g.girvi.customerId);
      if (!c) continue;
      if (!map.has(c.id)) {
        map.set(c.id, {
          customerId: c.id,
          name: c.name,
          phone: c.phone,
          accounts: 0,
          loan: 0,
          pendingPrincipal: 0,
          interestDue: 0,
        });
      }
      const row = map.get(c.id)!;
      row.accounts += 1;
      row.loan += g.girvi.loanAmount;
      row.pendingPrincipal += g.pendingPrincipal;
      row.interestDue += g.outstandingInterest;
    }
    return Array.from(map.values()).sort(
      (a, b) => b.pendingPrincipal - a.pendingPrincipal
    );
  }, [filteredGirvis, customerMap]);

  const overdueRows = useMemo(
    () =>
      filteredGirvis
        .filter((g) => g.effectiveStatus === 'Overdue')
        .sort((a, b) => b.overdueDays - a.overdueDays),
    [filteredGirvis]
  );

  const handleExportCSV = () => {
    if (reportTab === 'customer-pending') {
      downloadCSV(
        'customer-wise-pending-report.csv',
        [
          'Customer',
          'Mobile',
          'Accounts',
          'Total Loan',
          'Pending Principal',
          'Outstanding Interest',
        ],
        customerWisePending.map((r) => [
          r.name,
          r.phone,
          r.accounts,
          r.loan,
          r.pendingPrincipal,
          r.interestDue,
        ])
      );
    } else if (reportTab === 'overdue') {
      downloadCSV(
        'overdue-girvi-report.csv',
        [
          'Pledge Number',
          'Customer',
          'Mobile',
          'Due Date',
          'Overdue Days',
          'Pending Principal',
          'Outstanding Interest',
        ],
        overdueRows.map((g) => {
          const c = customerMap.get(g.girvi.customerId);
          return [
            g.girvi.pledgeNumber,
            c?.name || '',
            c?.phone || '',
            g.girvi.dueDate,
            g.overdueDays,
            g.pendingPrincipal,
            g.outstandingInterest,
          ];
        })
      );
    } else {
      downloadCSV(
        'paid-unpaid-girvi-report.csv',
        [
          'Pledge Number',
          'Customer',
          'Metal',
          'Loan Amount',
          'Principal Paid',
          'Pending Principal',
          'Interest Paid',
          'Outstanding Interest',
          'Status',
        ],
        filteredGirvis.map((g) => {
          const c = customerMap.get(g.girvi.customerId);
          return [
            g.girvi.pledgeNumber,
            c?.name || '',
            `${g.girvi.metalType} ${g.girvi.purity}`,
            g.girvi.loanAmount,
            g.principalPaid,
            g.pendingPrincipal,
            g.interestPaid,
            g.outstandingInterest,
            g.effectiveStatus === 'Closed' ? 'Paid' : g.effectiveStatus,
          ];
        })
      );
    }
  };

  return (
    <div className="space-y-6">
      {/* Header + Export Buttons */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print">
        <div>
          <h2 className="text-xl font-semibold text-[#0F1D3A]">Financial Reports</h2>
          <p className="text-sm text-slate-500">
            Filter Girvi accounts, customer pending balances, and overdue receivables
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-slate-200 text-slate-700 text-xs font-semibold rounded-lg hover:border-[#0F1D3A] whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-slate-200 text-slate-700 text-xs font-semibold rounded-lg hover:border-[#0F1D3A] whitespace-nowrap shrink-0"
          >
            <Printer className="w-3.5 h-3.5" />
            Print Report
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#0F1D3A] text-white text-xs font-semibold rounded-lg hover:bg-[#172B54] whitespace-nowrap shrink-0"
          >
            <FileDown className="w-3.5 h-3.5" />
            Save as PDF
          </button>
        </div>
      </div>

      {/* Filters Panel */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4 no-print">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <DateRangeFilter value={dateRange} onChange={setDateRange} />
          <button
            type="button"
            onClick={() => {
              setDateRange({ preset: 'all', from: '', to: '' });
              setPledgeMonth('');
              setPaymentStatus('All');
              setCustomerId('');
              setMetalType('All');
            }}
            className="text-xs font-medium text-[#9C7216] hover:underline"
          >
            Reset All Filters
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Pledge Month
            </label>
            <input
              type="month"
              value={pledgeMonth}
              onChange={(e) => setPledgeMonth(e.target.value)}
              className="w-full h-9 px-3 border border-slate-200 rounded-lg text-xs tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Payment Status
            </label>
            <select
              value={paymentStatus}
              onChange={(e) =>
                setPaymentStatus(e.target.value as 'All' | 'Active' | 'Overdue' | 'Paid')
              }
              className="w-full h-9 px-3 border border-slate-200 rounded-lg text-xs bg-white"
            >
              <option value="All">All Statuses</option>
              <option value="Active">Active (Unpaid)</option>
              <option value="Overdue">Overdue</option>
              <option value="Paid">Paid / Closed</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Customer
            </label>
            <select
              value={customerId}
              onChange={(e) => setCustomerId(e.target.value)}
              className="w-full h-9 px-3 border border-slate-200 rounded-lg text-xs bg-white"
            >
              <option value="">All Customers</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Metal Type
            </label>
            <select
              value={metalType}
              onChange={(e) => setMetalType(e.target.value as 'All' | MetalType)}
              className="w-full h-9 px-3 border border-slate-200 rounded-lg text-xs bg-white"
            >
              <option value="All">All Metals</option>
              <option value="Gold">Gold</option>
              <option value="Silver">Silver</option>
              <option value="Other">Other</option>
            </select>
          </div>
        </div>
      </div>

      {/* 5 Report Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <DashboardCard
          title="Total Girvi Accounts"
          value={totals.accounts}
          icon={Coins}
        />
        <DashboardCard
          title="Total Loan Amount"
          value={formatINR(totals.loanAmount)}
          icon={IndianRupee}
        />
        <DashboardCard
          title="Total Received"
          value={formatINR(totals.received)}
          icon={IndianRupee}
          tone="success"
        />
        <DashboardCard
          title="Total Pending"
          value={formatINR(totals.pending)}
          icon={Coins}
          tone="gold"
        />
        <DashboardCard
          title="Outstanding Interest"
          value={formatINR(totals.interestDue)}
          icon={Percent}
          tone={totals.interestDue > 0 ? 'warning' : 'default'}
        />
      </div>

      <ReportChart payments={filteredPayments} />

      {/* Detailed Report Tables */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden print-container">
        <div className="px-5 pt-3 border-b border-slate-200 flex items-center gap-6 overflow-x-auto no-print">
          {(
            [
              ['customer-pending', `Customer-Wise Pending (${customerWisePending.length})`],
              ['overdue', `Overdue Report (${overdueRows.length})`],
              ['paid-unpaid', `Paid & Unpaid Accounts (${filteredGirvis.length})`],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setReportTab(key)}
              className={`pb-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                reportTab === key
                  ? 'border-[#0F1D3A] text-[#0F1D3A]'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {reportTab === 'customer-pending' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Mobile</th>
                  <th className="py-3 px-4 text-right">Accounts</th>
                  <th className="py-3 px-4 text-right">Total Loan</th>
                  <th className="py-3 px-4 text-right">Pending Principal</th>
                  <th className="py-3 px-4 text-right">Outstanding Interest</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {customerWisePending.map((row) => (
                  <tr
                    key={row.customerId}
                    onClick={() =>
                      navigate('customer-detail', { customerId: row.customerId })
                    }
                    className="hover:bg-slate-50 cursor-pointer"
                  >
                    <td className="py-3 px-4 font-medium text-[#0F1D3A]">{row.name}</td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-600">
                      {formatPhone(row.phone)}
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums">{row.accounts}</td>
                    <td className="py-3 px-4 text-right tabular-nums">
                      {formatINR(row.loan)}
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums font-semibold text-[#0F1D3A]">
                      {formatINR(row.pendingPrincipal)}
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums font-medium text-amber-700">
                      {formatINR(row.interestDue)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {reportTab === 'overdue' && (
          <div className="overflow-x-auto">
            {overdueRows.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                No overdue accounts in the selected filter criteria.
              </div>
            ) : (
              <table className="w-full text-left border-collapse text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <tr>
                    <th className="py-3 px-4">Pledge #</th>
                    <th className="py-3 px-4">Customer</th>
                    <th className="py-3 px-4">Due Date</th>
                    <th className="py-3 px-4 text-right">Overdue Days</th>
                    <th className="py-3 px-4 text-right">Pending Principal</th>
                    <th className="py-3 px-4 text-right">Interest Due</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {overdueRows.map((g) => {
                    const c = customerMap.get(g.girvi.customerId);
                    return (
                      <tr
                        key={g.girvi.id}
                        onClick={() => navigate('girvi-detail', { girviId: g.girvi.id })}
                        className="hover:bg-red-50/40 cursor-pointer"
                      >
                        <td className="py-3 px-4 font-mono text-xs font-semibold text-[#0F1D3A]">
                          {g.girvi.pledgeNumber}
                        </td>
                        <td className="py-3 px-4">
                          <p className="font-medium text-slate-900">{c?.name}</p>
                          <p className="text-xs font-mono text-slate-500">{c?.phone}</p>
                        </td>
                        <td className="py-3 px-4 text-xs tabular-nums">
                          {formatDate(g.girvi.dueDate)}
                        </td>
                        <td className="py-3 px-4 text-right tabular-nums text-red-700 font-semibold">
                          <span className="inline-flex items-center gap-1">
                            <AlertTriangle className="w-3.5 h-3.5" />
                            {g.overdueDays} d
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right tabular-nums font-semibold">
                          {formatINR(g.pendingPrincipal)}
                        </td>
                        <td className="py-3 px-4 text-right tabular-nums text-amber-700 font-medium">
                          {formatINR(g.outstandingInterest)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        )}

        {reportTab === 'paid-unpaid' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="py-3 px-4">Pledge #</th>
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Metal</th>
                  <th className="py-3 px-4 text-right">Loan</th>
                  <th className="py-3 px-4 text-right">Prin. Paid</th>
                  <th className="py-3 px-4 text-right">Pending</th>
                  <th className="py-3 px-4 text-right">Int. Due</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredGirvis.map((g) => {
                  const c = customerMap.get(g.girvi.customerId);
                  return (
                    <tr
                      key={g.girvi.id}
                      onClick={() => navigate('girvi-detail', { girviId: g.girvi.id })}
                      className="hover:bg-slate-50 cursor-pointer"
                    >
                      <td className="py-3 px-4 font-mono text-xs font-semibold text-[#0F1D3A]">
                        {g.girvi.pledgeNumber}
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-900">{c?.name}</td>
                      <td className="py-3 px-4 text-xs text-slate-600">
                        {g.girvi.metalType} · {g.girvi.purity}
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums">
                        {formatINR(g.girvi.loanAmount)}
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums text-emerald-700">
                        {formatINR(g.principalPaid)}
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums font-semibold">
                        {formatINR(g.pendingPrincipal)}
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums text-amber-700">
                        {formatINR(g.outstandingInterest)}
                      </td>
                      <td className="py-3 px-4">
                        <StatusBadge
                          status={
                            g.effectiveStatus === 'Closed' ? 'Paid' : g.effectiveStatus
                          }
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
