import { useEffect } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { useGirviStore } from '@/src/hooks/useGirviStore';
import type { OnlineChannel, PaymentMode } from '@/src/types';
import { formatINR } from '@/src/utils/formatters';
import { getTodayISO } from '@/src/utils/interest';

const advanceSchema = z.object({
  customerId: z.string().min(1, 'Select a customer'),
  amount: z.coerce.number().positive('Advance amount must be > 0'),
  date: z.string().min(1, 'Date is required'),
  paymentMode: z.enum(['Cash', 'Online', 'Split']),
  cashAmount: z.coerce.number().min(0),
  onlineAmount: z.coerce.number().min(0),
  onlineChannel: z
    .enum(['UPI', 'PhonePe', 'Google Pay', 'QR', 'Bank Transfer', 'Card', 'Other'])
    .optional(),
  transactionId: z.string().optional(),
  notes: z.string().optional(),
});

type AdvanceFormValues = z.infer<typeof advanceSchema>;

export function AdvancePaymentForm({ initialCustomerId }: { initialCustomerId?: string }) {
  const { customers, getCustomerAdvanceBalance, recordAdvanceDeposit } = useGirviStore();

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<AdvanceFormValues>({
    resolver: zodResolver(advanceSchema) as never,
    defaultValues: {
      customerId: initialCustomerId || '',
      amount: 0,
      date: getTodayISO(),
      paymentMode: 'Cash',
      cashAmount: 0,
      onlineAmount: 0,
      onlineChannel: 'UPI',
      transactionId: '',
      notes: '',
    },
  });

  useEffect(() => {
    if (initialCustomerId) {
      setValue('customerId', initialCustomerId);
    }
  }, [initialCustomerId, setValue]);

  const customerId = watch('customerId');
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

  const currentAdvance = customerId ? getCustomerAdvanceBalance(customerId) : 0;

  const onSubmit = async (values: AdvanceFormValues) => {
    if (values.paymentMode === 'Split') {
      if (
        Math.abs(
          Number(values.cashAmount) + Number(values.onlineAmount) - Number(values.amount)
        ) > 0.5
      ) {
        toast.error('Cash + Online amounts must match total advance deposit');
        return;
      }
    }

    await recordAdvanceDeposit({
      customerId: values.customerId,
      amount: Number(values.amount),
      date: values.date,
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

    reset({
      customerId: values.customerId,
      amount: 0,
      date: getTodayISO(),
      paymentMode: 'Cash',
      cashAmount: 0,
      onlineAmount: 0,
      onlineChannel: 'UPI',
      transactionId: '',
      notes: '',
    });
  };

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
        <div>
          <h3 className="text-base font-semibold text-[#0F1D3A]">
            Receive Customer Advance
          </h3>
          <p className="text-xs text-slate-500">
            Deposits are held in the customer ledger and auto-adjust on new Girvi accounts
          </p>
        </div>
        {customerId && (
          <div className="text-right">
            <p className="text-[11px] text-slate-500">Current Advance Balance</p>
            <p className="text-sm font-bold text-emerald-700 tabular-nums">
              {formatINR(currentAdvance)}
            </p>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Customer *
          </label>
          <select
            {...register('customerId')}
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
            Advance Amount (₹) *
          </label>
          <input
            type="number"
            step="100"
            {...register('amount')}
            className="w-full h-10 px-3 border border-slate-200 rounded-lg text-sm font-semibold tabular-nums focus:outline-none focus:border-[#0F1D3A]"
          />
          {errors.amount && (
            <p className="mt-1 text-xs text-red-600">{errors.amount.message}</p>
          )}
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Date *</label>
          <input
            type="date"
            {...register('date')}
            className="w-full h-10 px-3 border border-slate-200 rounded-lg text-sm tabular-nums focus:outline-none focus:border-[#0F1D3A]"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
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

        {paymentMode === 'Split' && (
          <>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Cash (₹)
              </label>
              <input
                type="number"
                {...register('cashAmount')}
                className="w-full h-10 px-3 border border-slate-200 rounded-lg text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Online (₹)
              </label>
              <input
                type="number"
                {...register('onlineAmount')}
                className="w-full h-10 px-3 border border-slate-200 rounded-lg text-sm tabular-nums"
              />
            </div>
          </>
        )}

        {(paymentMode === 'Online' || paymentMode === 'Split') && (
          <>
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
                placeholder="Optional UTR"
                className="w-full h-10 px-3 border border-slate-200 rounded-lg text-sm font-mono"
              />
            </div>
          </>
        )}
      </div>

      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="flex-1">
          <label className="block text-xs font-medium text-slate-700 mb-1">Notes</label>
          <input
            type="text"
            {...register('notes')}
            placeholder="Advance purpose or remarks"
            className="w-full h-10 px-3 border border-slate-200 rounded-lg text-sm"
          />
        </div>
        <button
          type="submit"
          disabled={isSubmitting || !customerId}
          className="px-6 py-2.5 bg-[#0F1D3A] text-white text-sm font-medium rounded-lg hover:bg-[#172B54] disabled:opacity-50 whitespace-nowrap shrink-0"
        >
          Save Advance Deposit
        </button>
      </div>
    </form>
  );
}
