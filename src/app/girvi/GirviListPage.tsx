import { useMemo, useState } from 'react';
import { Coins, Eye, IndianRupee, Pencil, Plus, Trash2 } from 'lucide-react';
import { GirviFormModal } from '@/src/components/girvi/GirviFormModal';
import { GirviTable } from '@/src/components/girvi/GirviTable';
import { ConfirmationDialog } from '@/src/components/shared/ConfirmationDialog';
import { EmptyState } from '@/src/components/shared/EmptyState';
import { SearchInput } from '@/src/components/shared/SearchInput';
import { StatusBadge } from '@/src/components/shared/StatusBadge';
import { useDebounce } from '@/src/hooks/useDebounce';
import { useGirviStore } from '@/src/hooks/useGirviStore';
import type { GirviAccount, GirviStatus, MetalType } from '@/src/types';
import { formatDate, formatINR, formatWeight } from '@/src/utils/formatters';

export function GirviListPage() {
  const {
    girviSummaries,
    girviAccounts,
    customers,
    selectedCustomerId,
    navigate,
    deleteGirvi,
  } = useGirviStore();

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 180);
  const [statusFilter, setStatusFilter] = useState<'All' | GirviStatus>('All');
  const [metalFilter, setMetalFilter] = useState<'All' | MetalType>('All');
  const [formOpen, setFormOpen] = useState(false);
  const [editingGirvi, setEditingGirvi] = useState<GirviAccount | null>(null);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);

  const customerMap = useMemo(
    () => new Map(customers.map((c) => [c.id, c])),
    [customers]
  );

  const filtered = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    return girviSummaries
      .filter((item) => {
        if (statusFilter !== 'All' && item.effectiveStatus !== statusFilter) return false;
        if (metalFilter !== 'All' && item.girvi.metalType !== metalFilter) return false;
        if (!q) return true;
        const cust = customerMap.get(item.girvi.customerId);
        return (
          item.girvi.pledgeNumber.toLowerCase().includes(q) ||
          item.girvi.itemType.toLowerCase().includes(q) ||
          (cust?.name.toLowerCase().includes(q) ?? false) ||
          (cust?.phone.includes(q) ?? false)
        );
      })
      .sort((a, b) => b.girvi.pledgeDate.localeCompare(a.girvi.pledgeDate));
  }, [girviSummaries, statusFilter, metalFilter, debouncedSearch, customerMap]);

  const handleOpenEdit = (girviId: string) => {
    const found = girviAccounts.find((g) => g.id === girviId) || null;
    setEditingGirvi(found);
    setFormOpen(true);
  };

  const deleteTarget = girviAccounts.find((g) => g.id === deleteTargetId);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-[#0F1D3A]">Girvi Accounts</h2>
          <p className="text-sm text-slate-500">
            Manage gold and silver pledges, item valuations, and loan accounts
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingGirvi(null);
            setFormOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#0F1D3A] text-white text-sm font-medium rounded-lg hover:bg-[#172B54] whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          Create New Girvi
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search pledge #, item, customer, or mobile..."
          className="w-full lg:max-w-sm"
        />

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200/80">
            {(['All', 'Active', 'Overdue', 'Closed'] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStatusFilter(s)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  statusFilter === s
                    ? 'bg-white text-[#0F1D3A] shadow-xs'
                    : 'text-slate-600 hover:text-[#0F1D3A]'
                }`}
              >
                {s}
              </button>
            ))}
          </div>

          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200/80">
            {(['All', 'Gold', 'Silver', 'Other'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMetalFilter(m)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  metalFilter === m
                    ? 'bg-white text-[#0F1D3A] shadow-xs'
                    : 'text-slate-600 hover:text-[#0F1D3A]'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Coins}
          title="No Girvi accounts match these filters"
          description="Create a new Girvi pledge or clear your active filters to view accounts."
          actionLabel="Create Girvi"
          onAction={() => {
            setEditingGirvi(null);
            setFormOpen(true);
          }}
        />
      ) : (
        <>
          <div className="hidden md:block">
            <GirviTable
              data={filtered}
              customers={customers}
              onView={(id) => navigate('girvi-detail', { girviId: id })}
              onEdit={handleOpenEdit}
              onDelete={(id) => setDeleteTargetId(id)}
              onReceivePayment={(girviId, customerId) =>
                navigate('payments', {
                  paymentPrefill: { customerId, girviId },
                })
              }
            />
          </div>

          {/* Mobile Responsive Cards */}
          <div className="grid grid-cols-1 gap-3 md:hidden">
            {filtered.map((item) => {
              const cust = customerMap.get(item.girvi.customerId);
              return (
                <div
                  key={item.girvi.id}
                  className="bg-white border border-slate-200 rounded-xl p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <button
                        type="button"
                        onClick={() => navigate('girvi-detail', { girviId: item.girvi.id })}
                        className="font-mono text-sm font-semibold text-[#0F1D3A]"
                      >
                        {item.girvi.pledgeNumber}
                      </button>
                      <p className="text-sm font-medium text-slate-900 mt-0.5">
                        {cust?.name || 'Customer'}
                      </p>
                    </div>
                    <StatusBadge status={item.effectiveStatus} />
                  </div>

                  <div className="text-xs text-slate-600">
                    {item.girvi.itemType} · {item.girvi.metalType} {item.girvi.purity} ·{' '}
                    {formatWeight(item.girvi.netWeight)}
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 text-xs">
                    <div>
                      <p className="text-slate-400">Loan</p>
                      <p className="font-medium tabular-nums">
                        {formatINR(item.girvi.loanAmount)}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-400">Pending</p>
                      <p className="font-semibold text-[#0F1D3A] tabular-nums">
                        {formatINR(item.pendingPrincipal)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-slate-400">Int. Due</p>
                      <p className="font-semibold text-amber-700 tabular-nums">
                        {formatINR(item.outstandingInterest)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                    <span className="text-[11px] text-slate-500 tabular-nums">
                      Due {formatDate(item.girvi.dueDate)}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => navigate('girvi-detail', { girviId: item.girvi.id })}
                        className="p-1.5 rounded-lg border border-slate-200 text-slate-600"
                        aria-label="View"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleOpenEdit(item.girvi.id)}
                        className="p-1.5 rounded-lg border border-slate-200 text-slate-600"
                        aria-label="Edit"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTargetId(item.girvi.id)}
                        className="p-1.5 rounded-lg border border-red-200 text-red-600"
                        aria-label="Delete"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                      {item.effectiveStatus !== 'Closed' && (
                        <button
                          type="button"
                          onClick={() =>
                            navigate('payments', {
                              paymentPrefill: {
                                customerId: item.girvi.customerId,
                                girviId: item.girvi.id,
                              },
                            })
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0F1D3A] text-white text-xs font-medium"
                        >
                          <IndianRupee className="w-3 h-3" />
                          Pay
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      <GirviFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        editingGirvi={editingGirvi}
        preselectedCustomerId={selectedCustomerId}
      />

      <ConfirmationDialog
        open={Boolean(deleteTargetId)}
        title="Delete Girvi Account?"
        description={`Deleting ${deleteTarget?.pledgeNumber || 'this Girvi'} will permanently remove the pledge record and its linked payment history.`}
        confirmLabel="Delete Girvi"
        onConfirm={async () => {
          if (deleteTargetId) {
            await deleteGirvi(deleteTargetId);
            setDeleteTargetId(null);
          }
        }}
        onCancel={() => setDeleteTargetId(null)}
      />
    </div>
  );
}
