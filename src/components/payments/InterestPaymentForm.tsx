import { useEffect, useMemo, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { InterestSummary } from '@/src/components/shared/InterestSummary';
import { PaymentReceipt } from '@/src/components/shared/PaymentReceipt';
import { useGirviStore } from '@/src/hooks/useGirviStore';
import type { OnlineChannel, PaymentMode, PaymentTransaction } from '@/src/types';
import { formatINR } from '@/src/utils/formatters';
import { getTodayISO } from '@/src/utils/interest';

const interestSchema = z.object({
  customerId: z.string().min(1, 'Select a customer'),
  girviId: z.string().min(1, 'Select a Girvi account'),
  amount: z.coerce.number().positive('Interest payment amount must be > 0'),
  paymentDate: z.string().min(1, 'Payment date is required'),
  paymentMode: z.enum(['Cash', 'Online', 'Split']),
  cashAmount: z.coerce.number().min(0),
  onlineAmount: z.coerce.number().min(0),
  onlineChannel: z
    .enum(['UPI', 'PhonePe', 'Google Pay', 'QR', 'Bank Transfer', 'Card', 'Other'])
    .optional(),
  transactionId: z.string().optional(),
  notes: z.string().optional(),
});

type InterestFormValues = z.infer<typeof interestSchema>;

export function InterestPaymentForm({
  initialCustomerId,
  initialGirviId,
}: {
  initialCustomerId?: string;
  initialGirviId?: string;
}) {
  const { customers, girviSummaries, recordInterestPayment } = useGirviStore();
  const [receiptData, setReceiptData] = useState<PaymentTransaction | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<InterestFormValues>({
    resolver: zodResolver(interestSchema) as never,
    defaultValues: {
      customerId: initialCustomerId || '',
      girviId: initialGirviId || '',
      amount: 0,
      paymentDate: getTodayISO(),
      paymentMode: 'Cash',
      cashAmount: 0,
      onlineAmount: 0,
      onlineChannel: 'UPI',
      transactionId: '',
      notes: '',
    },
  });

  useEffect(() => {
    if (initialCustomerId) setValue('customerId', initialCustomerId);
    if (initialGirviId) setValue('girviId', initialGirviId);
  }, [initialCustomerId, initialGirviId, setValue]);

  const customerId = watch('customerId');
  const girviId = watch('girviId');
  const amount = Number(watch('amount')) || 0;
  const paymentMode = watch('paymentMode') as PaymentMode;

  useEffect(() => {
    if (paymentMode === 'Cash') {
      setValue('cashAmount', amount);
      setValue('onlineAmount', 0);
    } else if (paymentMode === 'Online') {
      setValue('cashAmount', 0);
      setValue('onlineAmount', amount);
    }
  }, [paymentMode, amount, setValue]);

  const customerGirvis = useMemo(
    () =>
      girviSummaries.filter(
        (g) => g.girvi.customerId === customerId && g.effectiveStatus !== 'Closed'
      ),
    [girviSummaries, customerId]
  );

  const selectedSummary = useMemo(
    () => girviSummaries.find((g) => g.girvi.id === girviId) || null,
    [girviSummaries, girviId]
  );

  const selectedCustomer = customers.find((c) => c.id === customerId) || null;

  const onSubmit = async (values: InterestFormValues) => {
    if (values.paymentMode === 'Split') {
      if (
        Math.abs(
          Number(values.cashAmount) + Number(values.onlineAmount) - Number(values.amount)
        ) > 0.5
      ) {
        toast.error('Cash + Online amounts must equal total interest amount');
        return;
      }
    }

    const tx = await recordInterestPayment({
      customerId: values.customerId,
      girviId: values.girviId,
      amount: Number(values.amount),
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
    });

    setReceiptData(tx);
    reset({
      customerId: values.customerId,
      girviId: values.girviId,
      amount: 0,
      paymentDate: getTodayISO(),
      paymentMode: 'Cash',
      cashAmount: 0,
      onlineAmount: 0,
      onlineChannel: 'UPI',
      transactionId: '',
      notes: '',
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <form
        onSubmit={handleSubmit(onSubmit)}
        className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5"
      >
        <div className="border-b border-slate-100 pb-3">
          <h3 className="text-base font-semibold text-[#0F1D3A]">
            Receive Interest Payment
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Calculated using simple interest for completed calendar months only (no compounding)
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Customer *
            </label>
            <select
              {...register('customerId')}
              onChange={(e) => {
                setValue('customerId', e.target.value);
                setValue('girviId', '');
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
              Girvi Account *
            </label>
            <select
              {...register('girviId')}
              disabled={!customerId}
              className="w-full h-10 px-3 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:border-[#0F1D3A] disabled:bg-slate-50"
            >
              <option value="">-- Select Girvi --</option>
              {customerGirvis.map((g) => (
                <option key={g.girvi.id} value={g.girvi.id}>
                  {g.girvi.pledgeNumber} · {g.girvi.itemType} (Int Due:{' '}
                  {formatINR(g.outstandingInterest)})
                </option>
              ))}
            </select>
            {errors.girviId && (
              <p className="mt-1 text-xs text-red-600">{errors.girviId.message}</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Interest Amount (₹) *
            </label>
            <input
              type="number"
              step="10"
              {...register('amount')}
              className="w-full h-10 px-3 border border-slate-200 rounded-lg text-sm font-semibold tabular-nums focus:outline-none focus:border-[#0F1D3A]"
            />
            {errors.amount && (
              <p className="mt-1 text-xs text-red-600">{errors.amount.message}</p>
            )}
            {selectedSummary && selectedSummary.outstandingInterest > 0 && (
              <button
                type="button"
                onClick={() => setValue('amount', selectedSummary.outstandingInterest)}
                className="mt-1 text-xs text-[#9C7216] hover:underline font-medium"
              >
                Fill outstanding ({formatINR(selectedSummary.outstandingInterest)})
              </button>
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

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Payment Mode *
            </label>
            <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg h-10">
              {(['Cash', 'Online', 'Split'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setValue('paymentMode', m)}
                  className={`text-xs font-medium rounded-md ${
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
                className="w-full h-10 px-3 border border-slate-200 rounded-lg text-sm bg-white"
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
                placeholder="UTR / Reference number"
                className="w-full h-10 px-3 border border-slate-200 rounded-lg text-sm font-mono"
              />
            </div>
          </div>
        )}

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Notes</label>
          <input
            type="text"
            {...register('notes')}
            placeholder="e.g. 3 months interest settled"
            className="w-full h-10 px-3 border border-slate-200 rounded-lg text-sm"
          />
        </div>

        <div className="pt-2 flex justify-end">
          <button
            type="submit"
            disabled={isSubmitting || !girviId}
            className="px-6 py-2.5 bg-[#B8860B] text-white text-sm font-medium rounded-lg hover:bg-[#9C7216] disabled:opacity-50"
          >
            Record Interest Payment
          </button>
        </div>
      </form>

      <div>
        {selectedSummary ? (
          <InterestSummary summary={selectedSummary} />
        ) : (
          <div className="bg-white border border-slate-200 rounded-xl p-5 text-xs text-slate-500">
            Select a customer and Girvi account to inspect completed months and simple interest
            breakdown.
          </div>
        )}
      </div>

      {receiptData && selectedCustomer && (
        <PaymentReceipt
          open={Boolean(receiptData)}
          onClose={() => setReceiptData(null)}
          title="Interest Payment Receipt"
          customer={selectedCustomer}
          payment={receiptData}
          girviSummary={girviSummaries.find((g) => g.girvi.id === receiptData.girviId)}
        />
      )}
    </div>
  );
}
