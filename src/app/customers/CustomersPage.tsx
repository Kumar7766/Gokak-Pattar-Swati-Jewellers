import { useMemo, useState } from 'react';
import { LayoutGrid, Plus, Table as TableIcon, Users } from 'lucide-react';
import { CustomerCard } from '@/src/components/customers/CustomerCard';
import { CustomerFormModal } from '@/src/components/customers/CustomerFormModal';
import { CustomerTable } from '@/src/components/customers/CustomerTable';
import { EmptyState } from '@/src/components/shared/EmptyState';
import { SearchInput } from '@/src/components/shared/SearchInput';
import { useDebounce } from '@/src/hooks/useDebounce';
import { useGirviStore } from '@/src/hooks/useGirviStore';
import type { Customer } from '@/src/types';

export function CustomersPage() {
  const { customerSummaries, customers, navigate } = useGirviStore();
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 180);
  const [filterMode, setFilterMode] = useState<'all' | 'pending' | 'overdue'>('all');
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);

  const filteredSummaries = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    return customerSummaries.filter((item) => {
      if (filterMode === 'pending' && item.totalPendingPrincipal <= 0) return false;
      if (filterMode === 'overdue' && item.overdueGirviCount === 0) return false;
      if (!q) return true;
      return (
        item.customer.name.toLowerCase().includes(q) ||
        item.customer.phone.includes(q) ||
        item.customer.address.toLowerCase().includes(q)
      );
    });
  }, [customerSummaries, debouncedSearch, filterMode]);

  const handleOpenEdit = (customerId: string) => {
    const found = customers.find((c) => c.id === customerId) || null;
    setEditingCustomer(found);
    setModalOpen(true);
  };

  return (
    <div className="space-y-5">
      {/* Header Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-[#0F1D3A]">Customer Directory</h2>
          <p className="text-sm text-slate-500">
            {customers.length} registered customers · Search by name, mobile, or address
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingCustomer(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#0F1D3A] text-white text-sm font-medium rounded-lg hover:bg-[#172B54] transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          Add New Customer
        </button>
      </div>

      {/* Filters Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search by name or mobile number..."
            className="w-full sm:max-w-sm"
          />

          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200/80 self-start">
            {(
              [
                ['all', 'All'],
                ['pending', 'Pending Balance'],
                ['overdue', 'Overdue'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilterMode(key)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  filterMode === key
                    ? 'bg-white text-[#0F1D3A] shadow-xs'
                    : 'text-slate-600 hover:text-[#0F1D3A]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="hidden md:inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200/80 self-start">
          <button
            type="button"
            onClick={() => setViewMode('table')}
            aria-label="Table view"
            className={`p-1.5 rounded-md transition-colors ${
              viewMode === 'table' ? 'bg-white text-[#0F1D3A] shadow-xs' : 'text-slate-500'
            }`}
          >
            <TableIcon className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setViewMode('cards')}
            aria-label="Card view"
            className={`p-1.5 rounded-md transition-colors ${
              viewMode === 'cards' ? 'bg-white text-[#0F1D3A] shadow-xs' : 'text-slate-500'
            }`}
          >
            <LayoutGrid className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Content */}
      {filteredSummaries.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No matching customers"
          description="Adjust your search query or add a new customer to start creating Girvi accounts."
          actionLabel="Add Customer"
          onAction={() => {
            setEditingCustomer(null);
            setModalOpen(true);
          }}
        />
      ) : (
        <>
          {/* Desktop Table or Cards */}
          <div className={viewMode === 'table' ? 'hidden md:block' : 'hidden'}>
            <CustomerTable
              data={filteredSummaries}
              onView={(id) => navigate('customer-detail', { customerId: id })}
              onEdit={handleOpenEdit}
              onReceivePayment={(id) =>
                navigate('payments', { paymentPrefill: { customerId: id } })
              }
            />
          </div>

          {/* Mobile Always Cards + Desktop Cards if selected */}
          <div
            className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 ${
              viewMode === 'table' ? 'md:hidden' : ''
            }`}
          >
            {filteredSummaries.map((item) => (
              <CustomerCard
                key={item.customer.id}
                summary={item}
                onView={() =>
                  navigate('customer-detail', { customerId: item.customer.id })
                }
                onEdit={() => handleOpenEdit(item.customer.id)}
                onReceivePayment={() =>
                  navigate('payments', {
                    paymentPrefill: { customerId: item.customer.id },
                  })
                }
              />
            ))}
          </div>
        </>
      )}

      <CustomerFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        editingCustomer={editingCustomer}
      />
    </div>
  );
}
