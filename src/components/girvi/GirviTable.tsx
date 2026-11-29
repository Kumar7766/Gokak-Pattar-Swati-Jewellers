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
import { ArrowUpDown, Eye, IndianRupee, Pencil, Trash2 } from 'lucide-react';
import { PaginationControls } from '@/src/components/shared/PaginationControls';
import { StatusBadge } from '@/src/components/shared/StatusBadge';
import { usePagination } from '@/src/hooks/usePagination';
import type { Customer, GirviComputedSummary } from '@/src/types';
import { formatDate, formatINR, formatWeight } from '@/src/utils/formatters';

interface GirviTableProps {
  data: GirviComputedSummary[];
  customers: Customer[];
  onView: (girviId: string) => void;
  onEdit: (girviId: string) => void;
  onDelete: (girviId: string) => void;
  onReceivePayment: (girviId: string, customerId: string) => void;
}

const features = tableFeatures({
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  sortFns: { alphanumeric: sortFn_alphanumeric, text: sortFn_text },
});

const columnHelper = createColumnHelper<typeof features, GirviComputedSummary>();

export function GirviTable({
  data,
  customers,
  onView,
  onEdit,
  onDelete,
  onReceivePayment,
}: GirviTableProps) {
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

  const customerMap = useMemo(
    () => new Map(customers.map((c) => [c.id, c])),
    [customers]
  );

  const columns = useMemo(
    () =>
      columnHelper.columns([
      columnHelper.accessor((row) => row.girvi.pledgeNumber, {
        id: 'pledgeNumber',
        header: 'Pledge #',
        cell: (info) => {
          const item = info.row.original;
          return (
            <div>
              <button
                type="button"
                onClick={() => onView(item.girvi.id)}
                className="font-mono text-sm font-semibold text-[#0F1D3A] hover:underline whitespace-nowrap"
              >
                {item.girvi.pledgeNumber}
              </button>
              <p className="text-xs text-slate-500 tabular-nums">
                {formatDate(item.girvi.pledgeDate)}
              </p>
            </div>
          );
        },
      }),
      columnHelper.accessor((row) => customerMap.get(row.girvi.customerId)?.name || '', {
        id: 'customer',
        header: 'Customer',
        cell: (info) => {
          const cust = customerMap.get(info.row.original.girvi.customerId);
          return (
            <div className="min-w-0">
              <p className="text-sm font-medium text-slate-900 truncate">
                {cust?.name || 'Unknown'}
              </p>
              <p className="text-xs font-mono text-slate-500">{cust?.phone}</p>
            </div>
          );
        },
      }),
      columnHelper.accessor((row) => row.girvi.itemType, {
        id: 'item',
        header: 'Item & Metal',
        cell: (info) => {
          const g = info.row.original.girvi;
          return (
            <div>
              <p className="text-sm text-slate-900 font-medium truncate max-w-[190px]">
                {g.itemType}
              </p>
              <p className="text-xs text-slate-500 tabular-nums">
                {g.metalType} · {g.purity} · {formatWeight(g.netWeight)}
              </p>
            </div>
          );
        },
      }),
      columnHelper.accessor((row) => row.girvi.loanAmount, {
        id: 'loanAmount',
        header: 'Loan Amount',
        cell: (info) => (
          <span className="text-sm tabular-nums text-slate-800 font-medium">
            {formatINR(info.getValue())}
          </span>
        ),
      }),
      columnHelper.accessor('pendingPrincipal', {
        header: 'Pending Prin.',
        cell: (info) => (
          <span className="text-sm tabular-nums font-semibold text-[#0F1D3A]">
            {formatINR(info.getValue())}
          </span>
        ),
      }),
      columnHelper.accessor('outstandingInterest', {
        header: 'Interest Due',
        cell: (info) => (
          <div className="text-right">
            <span className="text-sm tabular-nums font-medium text-amber-700">
              {formatINR(info.getValue())}
            </span>
            <p className="text-[11px] text-slate-400 tabular-nums">
              {info.row.original.completedMonths} mo
            </p>
          </div>
        ),
      }),
      columnHelper.accessor('effectiveStatus', {
        header: 'Status',
        cell: (info) => <StatusBadge status={info.getValue()} />,
      }),
      columnHelper.display({
        id: 'actions',
        header: 'Actions',
        cell: (info) => {
          const item = info.row.original;
          return (
            <div className="flex items-center justify-end gap-1">
              <button
                type="button"
                onClick={() => onView(item.girvi.id)}
                title="View details"
                className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-[#0F1D3A]"
              >
                <Eye className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onEdit(item.girvi.id)}
                title="Edit Girvi"
                className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-[#0F1D3A]"
              >
                <Pencil className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onDelete(item.girvi.id)}
                title="Delete Girvi"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-600"
              >
                <Trash2 className="w-4 h-4" />
              </button>
              {item.effectiveStatus !== 'Closed' && (
                <button
                  type="button"
                  onClick={() => onReceivePayment(item.girvi.id, item.girvi.customerId)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0F1D3A] text-white text-xs font-medium hover:bg-[#172B54] whitespace-nowrap shrink-0"
                >
                  <IndianRupee className="w-3 h-3" />
                  Pay
                </button>
              )}
            </div>
          );
        },
      }),
    ]),
    [customerMap, onView, onEdit, onDelete, onReceivePayment]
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
            {table.getHeaderGroups().map((hg) => (
              <tr
                key={hg.id}
                className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600"
              >
                {hg.headers.map((header) => {
                  const isNumeric = [
                    'loanAmount',
                    'pendingPrincipal',
                    'outstandingInterest',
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
                    'loanAmount',
                    'pendingPrincipal',
                    'outstandingInterest',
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
