import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Coins,
  FileText,
  IndianRupee,
  MapPin,
  Pencil,
  Plus,
  Trash2,
  Wallet,
} from 'lucide-react';
import { CustomerFormModal } from '@/src/components/customers/CustomerFormModal';
import { GirviFormModal } from '@/src/components/girvi/GirviFormModal';
import { CommunicationActions } from '@/src/components/shared/CommunicationActions';
import { ConfirmationDialog } from '@/src/components/shared/ConfirmationDialog';
import { CustomerStatement } from '@/src/components/shared/CustomerStatement';
import { DashboardCard } from '@/src/components/shared/DashboardCard';
import { EmptyState } from '@/src/components/shared/EmptyState';
import { StatusBadge } from '@/src/components/shared/StatusBadge';
import { useGirviStore } from '@/src/hooks/useGirviStore';
import { formatDate, formatINR, formatPhone, formatWeight } from '@/src/utils/formatters';

export function CustomerDetailPage() {
  const {
    selectedCustomerId,
    customerSummaries,
    girviSummaries,
    payments,
    advances,
    navigate,
    deleteCustomer,
  } = useGirviStore();

  const [activeTab, setActiveTab] = useState<'girvis' | 'payments' | 'advances'>('girvis');
  const [editOpen, setEditOpen] = useState(false);
  const [newGirviOpen, setNewGirviOpen] = useState(false);
  const [statementOpen, setStatementOpen] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const summary = useMemo(
    () => customerSummaries.find((c) => c.customer.id === selectedCustomerId) || null,
    [customerSummaries, selectedCustomerId]
  );

  const custGirvis = useMemo(
    () =>
      girviSummaries
        .filter((g) => g.girvi.customerId === selectedCustomerId)
        .sort((a, b) => b.girvi.pledgeDate.localeCompare(a.girvi.pledgeDate)),
    [girviSummaries, selectedCustomerId]
  );

  const custPayments = useMemo(
    () =>
      payments
        .filter((p) => p.customerId === selectedCustomerId)
        .sort((a, b) => b.paymentDate.localeCompare(a.paymentDate)),
    [payments, selectedCustomerId]
  );

  const custAdvances = useMemo(
    () =>
      advances
        .filter((a) => a.customerId === selectedCustomerId)
        .sort((a, b) => b.date.localeCompare(a.date)),
    [advances, selectedCustomerId]
  );

  if (!summary) {
    return (
      <EmptyState
        icon={Coins}
        title="Customer not found"
        description="Select a customer from the Customer Directory to view their account ledger."
        actionLabel="Back to Customers"
        onAction={() => navigate('customers')}
      />
    );
  }

  const { customer } = summary;

  const handleDelete = async () => {
    const ok = await deleteCustomer(customer.id);
    setConfirmDeleteOpen(false);
    if (ok) {
      navigate('customers');
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Breadcrumb & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => navigate('customers')}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-[#0F1D3A] self-start"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Customers
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setNewGirviOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#0F1D3A] text-white text-xs font-medium rounded-lg hover:bg-[#172B54] whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            Create New Girvi
          </button>
          <button
            type="button"
            onClick={() =>
              navigate('payments', { paymentPrefill: { customerId: customer.id } })
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#B8860B] text-white text-xs font-medium rounded-lg hover:bg-[#9C7216] whitespace-nowrap shrink-0"
          >
            <IndianRupee className="w-3.5 h-3.5" />
            Receive Payment
          </button>
          <button
            type="button"
            onClick={() => setStatementOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-slate-200 text-slate-700 text-xs font-medium rounded-lg hover:border-[#0F1D3A] whitespace-nowrap shrink-0"
          >
            <FileText className="w-3.5 h-3.5" />
            Print Statement
          </button>
        </div>
      </div>

      {/* Customer Profile Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
          <div className="flex items-start gap-4">
            {customer.photoUrl ? (
              <img
                src={customer.photoUrl}
                alt={customer.name}
                referrerPolicy="no-referrer"
                className="w-16 h-16 rounded-xl object-cover border border-slate-200 shrink-0"
              />
            ) : (
              <div className="w-16 h-16 rounded-xl bg-[#0F1D3A] text-[#F6DA86] flex items-center justify-center text-2xl font-bold shrink-0">
                {customer.name.charAt(0).toUpperCase()}
              </div>
            )}

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-3">
                <h2 className="text-xl font-semibold text-[#0F1D3A]">{customer.name}</h2>
                {customer.idProofType && (
                  <span className="text-xs text-slate-500">
                    KYC: {customer.idProofType}
                  </span>
                )}
              </div>
              <p className="mt-1 text-sm font-mono text-slate-700">
                {formatPhone(customer.phone)}
              </p>
              <p className="mt-1 text-xs text-slate-500 flex items-start gap-1.5">
                <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5 text-slate-400" />
                <span>{customer.address}</span>
              </p>
              {customer.notes && (
                <p className="mt-2 text-xs text-slate-600">{customer.notes}</p>
              )}
            </div>
          </div>

          <div className="flex flex-col sm:items-end gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setEditOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-700 hover:border-[#0F1D3A]"
              >
                <Pencil className="w-3.5 h-3.5" />
                Edit Customer
              </button>
              <button
                type="button"
                onClick={() => setConfirmDeleteOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-red-200 rounded-lg text-xs font-medium text-red-600 hover:bg-red-50"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete
              </button>
            </div>
            <CommunicationActions summary={summary} compact />
          </div>
        </div>

        {customer.idProofUrl && (
          <div className="mt-5 pt-4 border-t border-slate-100 flex items-center gap-3">
            <img
              src={customer.idProofUrl}
              alt="Customer ID Proof"
              referrerPolicy="no-referrer"
              className="w-20 h-14 rounded-lg object-cover border border-slate-200"
            />
            <div className="text-xs text-slate-500">
              <p className="font-medium text-slate-700">Uploaded ID Proof</p>
              <p>{customer.idProofType || 'Document'} on file</p>
            </div>
          </div>
        )}
      </div>

      {/* 4 Financial Summary Cards + Advance */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <DashboardCard
          title="Total Loan Amount"
          value={formatINR(summary.totalLoanAmount)}
          subtitle={`${summary.girviCount} Girvi accounts`}
          icon={Coins}
        />
        <DashboardCard
          title="Total Amount Received"
          value={formatINR(summary.totalAmountReceived)}
          subtitle={`Prin ${formatINR(summary.totalPrincipalReceived)} · Int ${formatINR(
            summary.totalInterestReceived
          )}`}
          icon={IndianRupee}
          tone="success"
        />
        <DashboardCard
          title="Total Pending Balance"
          value={formatINR(summary.totalPendingPrincipal)}
          subtitle={`${summary.activeGirviCount} active`}
          icon={Coins}
          tone="gold"
        />
        <DashboardCard
          title="Outstanding Interest"
          value={formatINR(summary.totalOutstandingInterest)}
          subtitle="Simple interest due"
          icon={IndianRupee}
          tone={summary.totalOutstandingInterest > 0 ? 'warning' : 'default'}
        />
        <DashboardCard
          title="Advance Balance"
          value={formatINR(summary.remainingAdvance)}
          subtitle="Available to adjust"
          icon={Wallet}
          tone={summary.remainingAdvance > 0 ? 'success' : 'default'}
          onClick={() => navigate('advances', { customerId: customer.id })}
        />
      </div>

      {/* Ledger Tabs */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-4 sm:px-6 pt-3 border-b border-slate-200 flex items-center gap-6 overflow-x-auto">
          {(
            [
              ['girvis', `Girvi Account History (${custGirvis.length})`],
              ['payments', `Payment History (${custPayments.length})`],
              ['advances', `Advance History (${custAdvances.length})`],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setActiveTab(key)}
              className={`pb-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === key
                  ? 'border-[#0F1D3A] text-[#0F1D3A]'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {activeTab === 'girvis' && (
          <div className="overflow-x-auto">
            {custGirvis.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                No Girvi accounts yet for this customer.
              </div>
            ) : (
              <table className="w-full text-left border-collapse text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <tr>
                    <th className="py-3 px-4">Pledge #</th>
                    <th className="py-3 px-4">Item &amp; Purity</th>
                    <th className="py-3 px-4 text-right">Net Wt</th>
                    <th className="py-3 px-4 text-right">Loan</th>
                    <th className="py-3 px-4 text-right">Pending Prin.</th>
                    <th className="py-3 px-4 text-right">Int. Due</th>
                    <th className="py-3 px-4">Due Date</th>
                    <th className="py-3 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {custGirvis.map((g) => (
                    <tr
                      key={g.girvi.id}
                      onClick={() => navigate('girvi-detail', { girviId: g.girvi.id })}
                      className="hover:bg-slate-50 cursor-pointer"
                    >
                      <td className="py-3 px-4 font-mono font-medium text-[#0F1D3A]">
                        {g.girvi.pledgeNumber}
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-medium text-slate-900">{g.girvi.itemType}</p>
                        <p className="text-xs text-slate-500">
                          {g.girvi.metalType} · {g.girvi.purity}
                        </p>
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums">
                        {formatWeight(g.girvi.netWeight)}
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums">
                        {formatINR(g.girvi.loanAmount)}
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums font-semibold text-[#0F1D3A]">
                        {formatINR(g.pendingPrincipal)}
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums text-amber-700 font-medium">
                        {formatINR(g.outstandingInterest)}
                      </td>
                      <td className="py-3 px-4 tabular-nums text-xs text-slate-600">
                        {formatDate(g.girvi.dueDate)}
                      </td>
                      <td className="py-3 px-4">
                        <StatusBadge status={g.effectiveStatus} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {activeTab === 'payments' && (
          <div className="overflow-x-auto">
            {custPayments.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                No payment transactions recorded yet.
              </div>
            ) : (
              <table className="w-full text-left border-collapse text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <tr>
                    <th className="py-3 px-4">Receipt #</th>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Type</th>
                    <th className="py-3 px-4">Mode</th>
                    <th className="py-3 px-4">Reference</th>
                    <th className="py-3 px-4 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {custPayments.map((p) => (
                    <tr key={p.id}>
                      <td className="py-3 px-4 font-mono text-xs text-slate-800">
                        {p.receiptNumber}
                      </td>
                      <td className="py-3 px-4 tabular-nums text-xs text-slate-600">
                        {formatDate(p.paymentDate)}
                      </td>
                      <td className="py-3 px-4 text-xs font-medium text-[#0F1D3A]">
                        {p.type}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-700">
                        {p.paymentMode}
                        {p.onlineChannel ? ` · ${p.onlineChannel}` : ''}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-500">
                        {p.transactionId || '—'}
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums font-semibold text-emerald-700">
                        {formatINR(p.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {activeTab === 'advances' && (
          <div className="overflow-x-auto">
            {custAdvances.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                No advance transactions recorded for this customer.
              </div>
            ) : (
              <table className="w-full text-left border-collapse text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <tr>
                    <th className="py-3 px-4">Receipt #</th>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Type</th>
                    <th className="py-3 px-4">Notes</th>
                    <th className="py-3 px-4 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {custAdvances.map((a) => (
                    <tr key={a.id}>
                      <td className="py-3 px-4 font-mono text-xs text-slate-800">
                        {a.receiptNumber}
                      </td>
                      <td className="py-3 px-4 tabular-nums text-xs text-slate-600">
                        {formatDate(a.date)}
                      </td>
                      <td className="py-3 px-4">
                        <StatusBadge status={a.type} />
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600">{a.notes || '—'}</td>
                      <td className="py-3 px-4 text-right tabular-nums font-semibold text-slate-900">
                        {formatINR(a.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>

      <CustomerFormModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        editingCustomer={customer}
      />

      <GirviFormModal
        open={newGirviOpen}
        onClose={() => setNewGirviOpen(false)}
        preselectedCustomerId={customer.id}
      />

      <CustomerStatement
        open={statementOpen}
        onClose={() => setStatementOpen(false)}
        summary={summary}
        girvis={custGirvis}
        payments={custPayments}
        advances={custAdvances}
      />

      <ConfirmationDialog
        open={confirmDeleteOpen}
        title="Delete Customer?"
        description={`Are you sure you want to delete ${customer.name}? Customers with existing Girvi accounts cannot be deleted.`}
        confirmLabel="Delete Customer"
        onConfirm={handleDelete}
        onCancel={() => setConfirmDeleteOpen(false)}
      />
    </div>
  );
}
