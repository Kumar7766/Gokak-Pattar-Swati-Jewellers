import { useMemo, useState } from 'react';
import {
  createColumnHelper,
  createSortedRowModel,
  rowSortingFeature,
  sortFn_alphanumeric,
  sortFn_text,
  type SortingState,
  tableFeatures,
  useTable,
} from '@tanstack/react-table';
import { ArrowUpDown, Eye, IndianRupee, Pencil } from 'lucide-react';
import { PaginationControls } from '@/src/components/shared/PaginationControls';
import { usePagination } from '@/src/hooks/usePagination';
import type { CustomerComputedSummary } from '@/src/types';
import { formatINR, formatPhone } from '@/src/utils/formatters';

interface CustomerTableProps {
  data: CustomerComputedSummary[];
  onView: (customerId: string) => void;
  onEdit: (customerId: string) => void;
  onReceivePayment: (customerId: string) => void;
}

const features = tableFeatures({
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  sortFns: { alphanumeric: sortFn_alphanumeric, text: sortFn_text },
});

const columnHelper = createColumnHelper<typeof features, CustomerComputedSummary>();

export function CustomerTable({
  data,
  onView,
  onEdit,
  onReceivePayment,
}: CustomerTableProps) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const {
    page,
    totalPages,
    totalItems,
    pageSize,
    paginatedItems,
    nextPage,
    prevPage,
  } = usePagination(data, 8);

  const columns = useMemo(
    () =>
      columnHelper.columns([
      columnHelper.accessor((row) => row.customer.name, {
        id: 'name',
        header: 'Customer',
        cell: (info) => {
          const item = info.row.original;
          return (
            <div className="flex items-center gap-3 min-w-0">
              {item.customer.photoUrl ? (
                <img
                  src={item.customer.photoUrl}
                  alt={item.customer.name}
                  referrerPolicy="no-referrer"
                  className="w-8 h-8 rounded-lg object-cover border border-slate-200 shrink-0"
                />
              ) : (
                <div className="w-8 h-8 rounded-lg bg-[#0F1D3A]/8 text-[#0F1D3A] flex items-center justify-center text-xs font-semibold shrink-0">
                  {item.customer.name.charAt(0).toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <button
                  type="button"
                  onClick={() => onView(item.customer.id)}
                  className="text-sm font-semibold text-[#0F1D3A] hover:underline truncate block text-left"
                >
                  {item.customer.name}
                </button>
                <p className="text-xs font-mono text-slate-500">
                  {formatPhone(item.customer.phone)}
                </p>
              </div>
            </div>
          );
        },
      }),
      columnHelper.accessor('activeGirviCount', {
        header: 'Girvi Accounts',
        cell: (info) => {
          const item = info.row.original;
          return (
            <div className="text-xs text-slate-700 tabular-nums">
              <span className="font-semibold">{item.activeGirviCount} active</span>
              <span className="text-slate-400"> / {item.girviCount} total</span>
              {item.overdueGirviCount > 0 && (
                <span className="ml-2 text-red-600 font-medium">
                  ({item.overdueGirviCount} overdue)
                </span>
              )}
            </div>
          );
        },
      }),
      columnHelper.accessor('totalLoanAmount', {
        header: 'Total Loan',
        cell: (info) => (
          <span className="text-sm text-slate-800 tabular-nums font-medium">
            {formatINR(info.getValue())}
          </span>
        ),
      }),
      columnHelper.accessor('totalPendingPrincipal', {
        header: 'Pending Principal',
        cell: (info) => (
          <span className="text-sm text-[#0F1D3A] tabular-nums font-semibold">
            {formatINR(info.getValue())}
          </span>
        ),
      }),
      columnHelper.accessor('totalOutstandingInterest', {
        header: 'Interest Due',
        cell: (info) => (
          <span className="text-sm text-amber-700 tabular-nums font-medium">
            {formatINR(info.getValue())}
          </span>
        ),
      }),
      columnHelper.accessor('remainingAdvance', {
        header: 'Advance',
        cell: (info) => (
          <span className="text-sm text-emerald-700 tabular-nums font-medium">
            {info.getValue() > 0 ? formatINR(info.getValue()) : '—'}
          </span>
        ),
      }),
      columnHelper.display({
        id: 'actions',
        header: 'Actions',
        cell: (info) => {
          const item = info.row.original;
          return (
            <div className="flex items-center justify-end gap-1.5">
              <button
                type="button"
                onClick={() => onView(item.customer.id)}
                title="View customer details"
                className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-[#0F1D3A]"
              >
                <Eye className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onEdit(item.customer.id)}
                title="Edit customer"
                className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-[#0F1D3A]"
              >
                <Pencil className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onReceivePayment(item.customer.id)}
                title="Receive payment"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0F1D3A] text-white text-xs font-medium hover:bg-[#172B54] whitespace-nowrap shrink-0"
              >
                <IndianRupee className="w-3 h-3" />
                Pay
              </button>
            </div>
          );
        },
      }),
    ]),
    [onView, onEdit, onReceivePayment]
  );

  const table = useTable({
    features,
    data: paginatedItems,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
  });

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            {table.getHeaderGroups().map((headerGroup) => (
              <tr
                key={headerGroup.id}
                className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600"
              >
                {headerGroup.headers.map((header) => {
                  const isNumeric = [
                    'totalLoanAmount',
                    'totalPendingPrincipal',
                    'totalOutstandingInterest',
                    'remainingAdvance',
                    'actions',
                  ].includes(header.id);
                  return (
                    <th
                      key={header.id}
                      className={`py-3 px-4 whitespace-nowrap ${
                        isNumeric ? 'text-right' : 'text-left'
                      }`}
                    >
                      {header.column.getCanSort() ? (
                        <button
                          type="button"
                          onClick={header.column.getToggleSortingHandler()}
                          className={`inline-flex items-center gap-1 hover:text-[#0F1D3A] ${
                            isNumeric ? 'flex-row-reverse' : ''
                          }`}
                        >
                          <table.FlexRender header={header} />
                          <ArrowUpDown className="w-3 h-3 text-slate-400" />
                        </button>
                      ) : (
                        <table.FlexRender header={header} />
                      )}
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody className="divide-y divide-slate-100">
            {table.getRowModel().rows.map((row) => (
              <tr key={row.id} className="hover:bg-slate-50/70 transition-colors">
                {row.getAllCells().map((cell) => {
                  const isNumeric = [
                    'totalLoanAmount',
                    'totalPendingPrincipal',
                    'totalOutstandingInterest',
                    'remainingAdvance',
                    'actions',
                  ].includes(cell.column.id);
                  return (
                    <td
                      key={cell.id}
                      className={`py-3 px-4 ${isNumeric ? 'text-right' : 'text-left'}`}
                    >
                      <table.FlexRender cell={cell} />
                    </td>
                  );
                })}
              </tr>
            ))}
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
  );
}
