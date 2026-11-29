import { useEffect, useMemo, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertTriangle, CheckCircle2, Printer, Wallet } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { PaymentReceipt } from '@/src/components/shared/PaymentReceipt';
import { useGirviStore } from '@/src/hooks/useGirviStore';
import type {
  OnlineChannel,
  PaymentMode,
  PaymentTransaction,
} from '@/src/types';
import { formatDate, formatINR } from '@/src/utils/formatters';
import { getTodayISO, previewOldestFirstAllocation } from '@/src/utils/interest';

const paymentSchema = z.object({
  customerId: z.string().min(1, 'Select a customer'),
  amount: z.coerce.number().positive('Payment amount must be greater than 0'),
  paymentDate: z.string().min(1, 'Payment date is required'),
  paymentMode: z.enum(['Cash', 'Online', 'Split']),
  cashAmount: z.coerce.number().min(0),
  onlineAmount: z.coerce.number().min(0),
  onlineChannel: z
    .enum(['UPI', 'PhonePe', 'Google Pay', 'QR', 'Bank Transfer', 'Card', 'Other'])
    .optional(),
  transactionId: z.string().optional(),
  notes: z.string().optional(),
  recordExcessAsAdvance: z.boolean().optional(),
});

type PaymentFormValues = z.infer<typeof paymentSchema>;

interface PaymentFormProps {
  initialCustomerId?: string;
  initialGirviId?: string;
}

export function PaymentForm({ initialCustomerId, initialGirviId }: PaymentFormProps) {
  const {
    customers,
    girviSummaries,
    recordPrincipalPayment,
  } = useGirviStore();

  const [selectedGirviIds, setSelectedGirviIds] = useState<string[]>([]);
  const [allocationMode, setAllocationMode] = useState<'oldest' | 'selected'>('oldest');
  const [lastReceipt, setLastReceipt] = useState<PaymentTransaction | null>(null);
  const [receiptOpen, setReceiptOpen] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<PaymentFormValues>({
    resolver: zodResolver(paymentSchema) as never,
    defaultValues: {
      customerId: initialCustomerId || '',
      amount: 0,
      paymentDate: getTodayISO(),
      paymentMode: 'Cash',
      cashAmount: 0,
      onlineAmount: 0,
      onlineChannel: 'UPI',
      transactionId: '',
      notes: '',
      recordExcessAsAdvance: true,
    },
  });

  useEffect(() => {
    if (initialCustomerId) {
      setValue('customerId', initialCustomerId);
    }
    if (initialGirviId) {
      setAllocationMode('selected');
      setSelectedGirviIds([initialGirviId]);
    }
  }, [initialCustomerId, initialGirviId, setValue]);

  const customerId = watch('customerId');
  const amount = Number(watch('amount')) || 0;
  const paymentMode = watch('paymentMode') as PaymentMode;
  const cashAmount = Number(watch('cashAmount')) || 0;
  const onlineAmount = Number(watch('onlineAmount')) || 0;
  const recordExcessAsAdvance = watch('recordExcessAsAdvance');

  // Keep cash/online synchronized when mode is Cash or Online
  useEffect(() => {
    if (paymentMode === 'Cash') {
      setValue('cashAmount', amount);
      setValue('onlineAmount', 0);
    } else if (paymentMode === 'Online') {
      setValue('cashAmount', 0);
      setValue('onlineAmount', amount);
    }
  }, [paymentMode, amount, setValue]);

  const customerPendingGirvis = useMemo(() => {
    if (!customerId) return [];
    return girviSummaries
      .filter((g) => g.girvi.customerId === customerId && g.pendingPrincipal > 0)
      .sort((a, b) => a.girvi.pledgeDate.localeCompare(b.girvi.pledgeDate));
  }, [girviSummaries, customerId]);

  const targetGirvis = useMemo(() => {
    if (allocationMode === 'oldest') return customerPendingGirvis;
    const filtered = customerPendingGirvis.filter((g) =>
      selectedGirviIds.includes(g.girvi.id)
    );
    return filtered.length > 0 ? filtered : customerPendingGirvis;
  }, [allocationMode, customerPendingGirvis, selectedGirviIds]);

  const allocationPreview = useMemo(
    () => previewOldestFirstAllocation(targetGirvis, amount),
    [targetGirvis, amount]
  );

  const totalPendingSelected = targetGirvis.reduce((s, g) => s + g.pendingPrincipal, 0);
  const selectedCustomer = customers.find((c) => c.id === customerId) || null;

  const toggleGirviSelection = (id: string) => {
    setSelectedGirviIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const onSubmit = async (values: PaymentFormValues) => {
    if (targetGirvis.length === 0) {
      toast.error('Selected customer has no pending principal Girvi accounts');
      return;
    }

    if (values.paymentMode === 'Split') {
      const splitTotal = Number(values.cashAmount) + Number(values.onlineAmount);
      if (Math.abs(splitTotal - Number(values.amount)) > 0.5) {
        toast.error('Cash amount + Online amount must equal total payment amount');
        return;
      }
    }

    if (allocationPreview.excessAmount > 0 && !values.recordExcessAsAdvance) {
      toast.error(
        'Payment exceeds pending principal. Reduce amount or enable excess-to-advance handling.'
      );
      return;
    }

    const created = await recordPrincipalPayment({
      customerId: values.customerId,
      paymentDate: values.paymentDate,
      paymentMode: values.paymentMode,
      cashAmount:
        values.paymentMode === 'Cash'
          ? Number(values.amount)
          : values.paymentMode === 'Online'
          ? 0
          : Number(values.cashAmount),
      onlineAmount:
        values.paymentMode === 'Online'
          ? Number(values.amount)
          : values.paymentMode === 'Cash'
          ? 0
          : Number(values.onlineAmount),
      onlineChannel:
        values.paymentMode === 'Cash'
          ? undefined
          : (values.onlineChannel as OnlineChannel),
      transactionId: values.transactionId?.trim() || undefined,
      notes: values.notes?.trim() || undefined,
      allocations: allocationPreview.allocations
        .filter((a) => a.allocatedAmount > 0)
        .map((a) => ({ girviId: a.girviId, amount: a.allocatedAmount })),
      excessAsAdvanceAmount: values.recordExcessAsAdvance
        ? allocationPreview.excessAmount
        : 0,
    });

    if (created[0]) {
      setLastReceipt(created[0]);
      setReceiptOpen(true);
    }
    reset({
      customerId: values.customerId,
      amount: 0,
      paymentDate: getTodayISO(),
      paymentMode: 'Cash',
      cashAmount: 0,
      onlineAmount: 0,
      onlineChannel: 'UPI',
      transactionId: '',
      notes: '',
      recordExcessAsAdvance: true,
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Left Form */}
      <form
        onSubmit={handleSubmit(onSubmit)}
        className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5"
      >
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-base font-semibold text-[#0F1D3A]">
              Receive Principal Payment
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Principal settlements are recorded separately from interest payments
            </p>
          </div>
          {lastReceipt && (
            <button
              type="button"
              onClick={() => setReceiptOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-lg text-xs font-medium"
            >
              <Printer className="w-3.5 h-3.5" />
              Last Receipt Ready
            </button>
          )}
        </div>

        {/* Customer Selection */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Customer *
            </label>
            <select
              {...register('customerId')}
              onChange={(e) => {
                setValue('customerId', e.target.value);
                setSelectedGirviIds([]);
                setAllocationMode('oldest');
              }}
              className="w-full h-10 px-3 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:border-[#0F1D3A]"
            >
              <option value="">-- Select Customer --</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.phone})
                </option>
              ))}
            </select>
            {errors.customerId && (
              <p className="mt-1 text-xs text-red-600">{errors.customerId.message}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Payment Date *
            </label>
            <input
              type="date"
              {...register('paymentDate')}
              className="w-full h-10 px-3 border border-slate-200 rounded-lg text-sm tabular-nums focus:outline-none focus:border-[#0F1D3A]"
            />
          </div>
        </div>

        {/* Pending Girvis Selection */}
        {customerId && (
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-700">
                Pending Girvi Accounts ({customerPendingGirvis.length})
              </span>
              <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                <button
                  type="button"
                  onClick={() => setAllocationMode('oldest')}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md ${
                    allocationMode === 'oldest'
                      ? 'bg-white text-[#0F1D3A] shadow-xs'
                      : 'text-slate-600'
                  }`}
                >
                  Oldest First (Auto)
                </button>
                <button
                  type="button"
                  onClick={() => setAllocationMode('selected')}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md ${
                    allocationMode === 'selected'
                      ? 'bg-white text-[#0F1D3A] shadow-xs'
                      : 'text-slate-600'
                  }`}
                >
                  Select Specific
                </button>
              </div>
            </div>

            {customerPendingGirvis.length === 0 ? (
              <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-500">
                No pending principal balances found for this customer.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {customerPendingGirvis.map((g) => {
                  const checked =
                    allocationMode === 'oldest' || selectedGirviIds.includes(g.girvi.id);
                  return (
                    <label
                      key={g.girvi.id}
                      className={`flex items-start gap-2.5 p-3 rounded-lg border text-xs cursor-pointer transition-colors ${
                        checked
                          ? 'border-[#0F1D3A] bg-[#0F1D3A]/3'
                          : 'border-slate-200 bg-white'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={allocationMode === 'oldest'}
                        onChange={() => toggleGirviSelection(g.girvi.id)}
                        className="mt-0.5 rounded border-slate-300 text-[#0F1D3A]"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono font-semibold text-[#0F1D3A]">
                            {g.girvi.pledgeNumber}
                          </span>
                          <span className="font-semibold tabular-nums text-slate-900">
                            {formatINR(g.pendingPrincipal)}
                          </span>
                        </div>
                        <p className="text-slate-500 mt-0.5 truncate">
                          {g.girvi.itemType} · {formatDate(g.girvi.pledgeDate)}
                        </p>
                      </div>
                    </label>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Amount & Payment Mode */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Payment Amount (₹) *
            </label>
            <input
              type="number"
              step="100"
              {...register('amount')}
              placeholder="Enter principal amount"
              className="w-full h-10 px-3 border border-slate-200 rounded-lg text-sm font-semibold tabular-nums focus:outline-none focus:border-[#0F1D3A]"
            />
            {errors.amount && (
              <p className="mt-1 text-xs text-red-600">{errors.amount.message}</p>
            )}
            {totalPendingSelected > 0 && (
              <button
                type="button"
                onClick={() => setValue('amount', totalPendingSelected)}
                className="mt-1 text-xs text-[#9C7216] hover:underline font-medium"
              >
                Fill full pending principal ({formatINR(totalPendingSelected)})
              </button>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Payment Mode *
            </label>
            <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 rounded-lg h-10">
              {(['Cash', 'Online', 'Split'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setValue('paymentMode', m)}
                  className={`text-xs font-medium rounded-md transition-colors ${
                    paymentMode === m
                      ? 'bg-white text-[#0F1D3A] shadow-xs'
                      : 'text-slate-600'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Cash / Online Split Details */}
        {paymentMode === 'Split' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-3.5 rounded-lg bg-slate-50 border border-slate-200">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Cash Amount (₹)
              </label>
              <input
                type="number"
                {...register('cashAmount')}
                className="w-full h-9 px-3 bg-white border border-slate-200 rounded-lg text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Online Amount (₹)
              </label>
              <input
                type="number"
                {...register('onlineAmount')}
                className="w-full h-9 px-3 bg-white border border-slate-200 rounded-lg text-sm tabular-nums"
              />
            </div>
            {Math.abs(cashAmount + onlineAmount - amount) > 0.5 && (
              <p className="sm:col-span-2 text-xs text-red-600">
                Split total ({formatINR(cashAmount + onlineAmount)}) must match Payment Amount (
                {formatINR(amount)}).
              </p>
            )}
          </div>
        )}

        {(paymentMode === 'Online' || paymentMode === 'Split') && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Online Channel
              </label>
              <select
                {...register('onlineChannel')}
                className="w-full h-10 px-3 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:border-[#0F1D3A]"
              >
                <option value="UPI">UPI</option>
                <option value="PhonePe">PhonePe</option>
                <option value="Google Pay">Google Pay</option>
                <option value="QR">QR</option>
                <option value="Bank Transfer">Bank Transfer</option>
                <option value="Card">Card</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Transaction ID / UTR
              </label>
              <input
                type="text"
                {...register('transactionId')}
                placeholder="e.g. UTR6281990123"
                className="w-full h-10 px-3 border border-slate-200 rounded-lg text-sm font-mono focus:outline-none focus:border-[#0F1D3A]"
              />
            </div>
          </div>
        )}

        {/* Overpayment Warning */}
        {allocationPreview.excessAmount > 0 && (
          <div className="p-4 rounded-lg bg-amber-50 border border-amber-200 space-y-2.5">
            <div className="flex items-start gap-2.5 text-amber-900">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
              <div className="text-xs">
                <p className="font-semibold">
                  Overpayment detected ({formatINR(allocationPreview.excessAmount)} excess)
                </p>
                <p className="mt-0.5 text-amber-800">
                  This payment exceeds the pending principal ({formatINR(totalPendingSelected)}).
                </p>
              </div>
            </div>
            <label className="flex items-center gap-2 text-xs font-medium text-amber-900 cursor-pointer">
              <input
                type="checkbox"
                {...register('recordExcessAsAdvance')}
                className="rounded border-amber-400 text-[#0F1D3A]"
              />
              <Wallet className="w-3.5 h-3.5" />
              Record excess {formatINR(allocationPreview.excessAmount)} as Customer Advance
            </label>
          </div>
        )}

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Notes</label>
          <input
            type="text"
            {...register('notes')}
            placeholder="Optional payment remarks"
            className="w-full h-10 px-3 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-[#0F1D3A]"
          />
        </div>

        <div className="pt-2 flex justify-end">
          <button
            type="submit"
            disabled={isSubmitting || !customerId}
            className="px-6 py-2.5 bg-[#0F1D3A] text-white text-sm font-medium rounded-lg hover:bg-[#172B54] disabled:opacity-50"
          >
            Record Principal Payment
          </button>
        </div>
      </form>

      {/* Right Live Allocation Preview */}
      <div className="space-y-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <h3 className="text-sm font-semibold text-[#0F1D3A] pb-2 border-b border-slate-100">
            Live Allocation Preview
          </h3>

          {!customerId || targetGirvis.length === 0 ? (
            <p className="text-xs text-slate-500">
              Select a customer with active principal balances to preview settlement order.
            </p>
          ) : (
            <div className="space-y-3">
              {allocationPreview.allocations.map((alloc) => (
                <div
                  key={alloc.girviId}
                  className="p-3 rounded-lg bg-slate-50 border border-slate-200/80 text-xs space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-semibold text-[#0F1D3A]">
                      {alloc.pledgeNumber}
                    </span>
                    <span className="text-slate-500 tabular-nums">
                      {formatDate(alloc.pledgeDate)}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Pending Before</span>
                    <span className="tabular-nums">{formatINR(alloc.pendingBefore)}</span>
                  </div>
                  <div className="flex justify-between text-emerald-700 font-medium">
                    <span>Allocated Now</span>
                    <span className="tabular-nums">− {formatINR(alloc.allocatedAmount)}</span>
                  </div>
                  <div className="flex justify-between font-semibold text-slate-900 pt-1 border-t border-slate-200">
                    <span>Balance After</span>
                    <span className="tabular-nums">{formatINR(alloc.pendingAfter)}</span>
                  </div>
                </div>
              ))}

              {allocationPreview.excessAmount > 0 && recordExcessAsAdvance && (
                <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs flex items-center justify-between text-emerald-900">
                  <span className="font-medium flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
                    Added to Advance
                  </span>
                  <span className="font-bold tabular-nums">
                    {formatINR(allocationPreview.excessAmount)}
                  </span>
                </div>
              )}

              <div className="pt-2 border-t border-slate-200 flex justify-between text-sm font-semibold text-[#0F1D3A]">
                <span>Remaining Principal</span>
                <span className="tabular-nums">
                  {formatINR(Math.max(0, totalPendingSelected - amount))}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {lastReceipt && (
        <PaymentReceipt
          open={receiptOpen}
          onClose={() => setReceiptOpen(false)}
          title="Principal Payment Receipt"
          customer={
            customers.find((c) => c.id === lastReceipt.customerId) ||
            selectedCustomer ||
            customers[0]
          }
          payment={lastReceipt}
          girviSummary={girviSummaries.find((g) => g.girvi.id === lastReceipt.girviId)}
        />
      )}
    </div>
  );
}
