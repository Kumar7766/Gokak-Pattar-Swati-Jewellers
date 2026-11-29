import { useEffect, useMemo, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, Wallet, X } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { FinancialSummary } from '@/src/components/shared/FinancialSummary';
import { ImageUpload } from '@/src/components/shared/ImageUpload';
import { useGirviStore } from '@/src/hooks/useGirviStore';
import type { GirviAccount, MetalType, PurityType } from '@/src/types';
import { formatINR, normalizePhoneDigits } from '@/src/utils/formatters';
import { getTodayISO } from '@/src/utils/interest';

const girviFormSchema = z
  .object({
    customerMode: z.enum(['existing', 'new']),
    customerId: z.string().optional(),
    newCustomerName: z.string().optional(),
    newCustomerPhone: z.string().optional(),
    newCustomerAddress: z.string().optional(),
    newCustomerPhotoUrl: z.string().optional(),
    newCustomerIdProofUrl: z.string().optional(),
    pledgeNumber: z.string().trim().min(3, 'Pledge number is required'),
    pledgeDate: z.string().min(1, 'Pledge date is required'),
    dueDate: z.string().min(1, 'Due date is required'),
    metalType: z.enum(['Gold', 'Silver', 'Other']),
    purity: z.enum(['24K', '22K', '20K', '18K', '925 Silver', '999 Silver', 'Other']),
    grossWeight: z.coerce.number().positive('Gross weight must be > 0'),
    netWeight: z.coerce.number().positive('Net weight must be > 0'),
    ratePerGram: z.coerce.number().positive('Rate per gram must be > 0'),
    itemType: z.string().trim().min(2, 'Item type is required'),
    itemDescription: z.string().trim().min(2, 'Item description is required'),
    identifyingMarks: z.string().trim().min(1, 'Identifying marks are required'),
    itemPhotoUrl: z.string().optional(),
    loanAmount: z.coerce.number().positive('Loan amount must be > 0'),
    monthlyInterestRate: z.coerce
      .number()
      .min(0.1, 'Interest rate must be > 0')
      .max(25, 'Check interest rate'),
    interestStartDate: z.string().min(1, 'Interest start date is required'),
    notes: z.string().optional(),
    adjustAdvance: z.boolean().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.customerMode === 'existing' && !data.customerId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Select a customer',
        path: ['customerId'],
      });
    }
    if (data.customerMode === 'new') {
      if (!data.newCustomerName || data.newCustomerName.trim().length < 2) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Customer name is required',
          path: ['newCustomerName'],
        });
      }
      if (!data.newCustomerPhone || normalizePhoneDigits(data.newCustomerPhone).length !== 10) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Valid 10-digit mobile number is required',
          path: ['newCustomerPhone'],
        });
      }
      if (!data.newCustomerAddress || data.newCustomerAddress.trim().length < 4) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Address is required',
          path: ['newCustomerAddress'],
        });
      }
    }
    if (data.netWeight > data.grossWeight) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Net weight cannot exceed gross weight',
        path: ['netWeight'],
      });
    }
  });

type GirviFormValues = z.infer<typeof girviFormSchema>;

interface GirviFormModalProps {
  open: boolean;
  onClose: () => void;
  editingGirvi?: GirviAccount | null;
  preselectedCustomerId?: string | null;
}

function addMonthsISO(isoDate: string, months: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, m - 1 + months, d);
  const yy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function GirviFormModal({
  open,
  onClose,
  editingGirvi,
  preselectedCustomerId,
}: GirviFormModalProps) {
  const {
    customers,
    settings,
    getNextPledgeNumber,
    getCustomerAdvanceBalance,
    addCustomer,
    addGirvi,
    updateGirvi,
  } = useGirviStore();

  const [stepError, setStepError] = useState<string | null>(null);
  const today = getTodayISO();

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<GirviFormValues>({
    resolver: zodResolver(girviFormSchema) as never,
    defaultValues: {
      customerMode: 'existing',
      customerId: preselectedCustomerId || customers[0]?.id || '',
      pledgeNumber: getNextPledgeNumber(),
      pledgeDate: today,
      dueDate: addMonthsISO(today, 6),
      metalType: 'Gold',
      purity: '22K',
      grossWeight: 0,
      netWeight: 0,
      ratePerGram: settings.currentGoldRate22K,
      itemType: '',
      itemDescription: '',
      identifyingMarks: '',
      loanAmount: 0,
      monthlyInterestRate: settings.defaultGoldInterestRate,
      interestStartDate: today,
      notes: '',
      adjustAdvance: true,
    },
  });

  useEffect(() => {
    if (!open) return;
    setStepError(null);
    if (editingGirvi) {
      reset({
        customerMode: 'existing',
        customerId: editingGirvi.customerId,
        pledgeNumber: editingGirvi.pledgeNumber,
        pledgeDate: editingGirvi.pledgeDate,
        dueDate: editingGirvi.dueDate,
        metalType: editingGirvi.metalType,
        purity: editingGirvi.purity,
        grossWeight: editingGirvi.grossWeight,
        netWeight: editingGirvi.netWeight,
        ratePerGram: editingGirvi.ratePerGram,
        itemType: editingGirvi.itemType,
        itemDescription: editingGirvi.itemDescription,
        identifyingMarks: editingGirvi.identifyingMarks,
        itemPhotoUrl: editingGirvi.itemPhotoUrl,
        loanAmount: editingGirvi.loanAmount,
        monthlyInterestRate: editingGirvi.monthlyInterestRate,
        interestStartDate: editingGirvi.interestStartDate,
        notes: editingGirvi.notes || '',
        adjustAdvance: false,
      });
    } else {
      reset({
        customerMode: customers.length > 0 ? 'existing' : 'new',
        customerId: preselectedCustomerId || customers[0]?.id || '',
        newCustomerName: '',
        newCustomerPhone: '',
        newCustomerAddress: '',
        pledgeNumber: getNextPledgeNumber(),
        pledgeDate: today,
        dueDate: addMonthsISO(today, 6),
        metalType: 'Gold',
        purity: '22K',
        grossWeight: 0,
        netWeight: 0,
        ratePerGram: settings.currentGoldRate22K,
        itemType: '',
        itemDescription: '',
        identifyingMarks: '',
        itemPhotoUrl: undefined,
        loanAmount: 0,
        monthlyInterestRate: settings.defaultGoldInterestRate,
        interestStartDate: today,
        notes: '',
        adjustAdvance: true,
      });
    }
  }, [open, editingGirvi, preselectedCustomerId, customers, settings, getNextPledgeNumber, today, reset]);

  const customerMode = watch('customerMode');
  const customerId = watch('customerId');
  const newCustomerPhone = watch('newCustomerPhone');
  const newCustomerPhotoUrl = watch('newCustomerPhotoUrl');
  const newCustomerIdProofUrl = watch('newCustomerIdProofUrl');
  const itemPhotoUrl = watch('itemPhotoUrl');
  const netWeight = Number(watch('netWeight')) || 0;
  const ratePerGram = Number(watch('ratePerGram')) || 0;
  const loanAmount = Number(watch('loanAmount')) || 0;
  const monthlyInterestRate = Number(watch('monthlyInterestRate')) || 0;
  const adjustAdvance = watch('adjustAdvance');

  const estimatedValue = Math.round(netWeight * ratePerGram);
  const monthlyInterestPreview = Math.round((loanAmount * monthlyInterestRate) / 100);

  const existingAdvanceBalance = useMemo(() => {
    if (editingGirvi || customerMode !== 'existing' || !customerId) return 0;
    return getCustomerAdvanceBalance(customerId);
  }, [editingGirvi, customerMode, customerId, getCustomerAdvanceBalance]);

  const advanceToApply =
    !editingGirvi && adjustAdvance && existingAdvanceBalance > 0
      ? Math.min(existingAdvanceBalance, loanAmount)
      : 0;

  const duplicateCustomer = useMemo(() => {
    if (customerMode !== 'new') return null;
    const digits = normalizePhoneDigits(newCustomerPhone || '');
    if (digits.length < 10) return null;
    return customers.find((c) => normalizePhoneDigits(c.phone) === digits) || null;
  }, [customerMode, newCustomerPhone, customers]);

  const handleMetalChange = (metal: MetalType) => {
    setValue('metalType', metal);
    if (metal === 'Gold') {
      setValue('purity', '22K');
      setValue('ratePerGram', settings.currentGoldRate22K);
      setValue('monthlyInterestRate', settings.defaultGoldInterestRate);
    } else if (metal === 'Silver') {
      setValue('purity', '925 Silver');
      setValue('ratePerGram', settings.currentSilverRate);
      setValue('monthlyInterestRate', settings.defaultSilverInterestRate);
    } else {
      setValue('purity', 'Other');
    }
  };

  if (!open) return null;

  const onSubmit = async (values: GirviFormValues) => {
    setStepError(null);
    let resolvedCustomerId = values.customerId || '';

    if (values.customerMode === 'new') {
      if (duplicateCustomer) {
        setStepError(
          `Customer with mobile ${duplicateCustomer.phone} already exists. Please select "${duplicateCustomer.name}" from Existing Customer.`
        );
        return;
      }
      const createdCust = await addCustomer({
        name: values.newCustomerName!.trim(),
        phone: normalizePhoneDigits(values.newCustomerPhone!),
        address: values.newCustomerAddress!.trim(),
        photoUrl: values.newCustomerPhotoUrl,
        idProofUrl: values.newCustomerIdProofUrl,
        idProofType: 'Aadhaar Card',
      });
      resolvedCustomerId = createdCust.id;
    }

    const payload = {
      pledgeNumber: values.pledgeNumber.trim(),
      customerId: resolvedCustomerId,
      pledgeDate: values.pledgeDate,
      dueDate: values.dueDate,
      metalType: values.metalType as MetalType,
      purity: values.purity as PurityType,
      grossWeight: Number(values.grossWeight),
      netWeight: Number(values.netWeight),
      ratePerGram: Number(values.ratePerGram),
      estimatedValue: Math.round(Number(values.netWeight) * Number(values.ratePerGram)),
      itemType: values.itemType.trim(),
      itemDescription: values.itemDescription.trim(),
      identifyingMarks: values.identifyingMarks.trim(),
      itemPhotoUrl: values.itemPhotoUrl,
      loanAmount: Number(values.loanAmount),
      monthlyInterestRate: Number(values.monthlyInterestRate),
      interestStartDate: values.interestStartDate,
      notes: values.notes?.trim() || undefined,
      advanceAdjustedAmount: editingGirvi ? editingGirvi.advanceAdjustedAmount : advanceToApply,
    };

    if (editingGirvi) {
      await updateGirvi(editingGirvi.id, payload);
    } else {
      await addGirvi(payload, advanceToApply);
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="girvi-modal-title"
    >
      <div className="w-full max-w-4xl max-h-[92vh] overflow-y-auto bg-white rounded-xl border border-slate-200 shadow-xl">
        <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 bg-white border-b border-slate-200">
          <div>
            <h2 id="girvi-modal-title" className="text-base font-semibold text-[#0F1D3A]">
              {editingGirvi ? `Edit Girvi (${editingGirvi.pledgeNumber})` : 'Create New Girvi Pledge'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Complete customer, pledged ornament valuation, and loan terms
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-6">
          {stepError && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{stepError}</span>
            </div>
          )}

          {/* Section 1: Customer Information */}
          <section className="space-y-4 pb-6 border-b border-slate-200">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-sm font-semibold text-[#0F1D3A]">
                1. Customer Information
              </h3>
              {!editingGirvi && (
                <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                  <button
                    type="button"
                    onClick={() => setValue('customerMode', 'existing')}
                    className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                      customerMode === 'existing'
                        ? 'bg-white text-[#0F1D3A] shadow-xs'
                        : 'text-slate-600'
                    }`}
                  >
                    Existing Customer
                  </button>
                  <button
                    type="button"
                    onClick={() => setValue('customerMode', 'new')}
                    className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                      customerMode === 'new'
                        ? 'bg-white text-[#0F1D3A] shadow-xs'
                        : 'text-slate-600'
                    }`}
                  >
                    Add New Customer
                  </button>
                </div>
              )}
            </div>

            {customerMode === 'existing' ? (
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Select Customer *
                </label>
                <select
                  {...register('customerId')}
                  disabled={Boolean(editingGirvi)}
                  className="w-full h-10 px-3 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:border-[#0F1D3A] disabled:bg-slate-50"
                >
                  <option value="">-- Choose Customer --</option>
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
            ) : (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Customer Name *
                    </label>
                    <input
                      type="text"
                      {...register('newCustomerName')}
                      placeholder="Full name"
                      className="w-full h-10 px-3 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-[#0F1D3A]"
                    />
                    {errors.newCustomerName && (
                      <p className="mt-1 text-xs text-red-600">
                        {errors.newCustomerName.message}
                      </p>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Mobile Number *
                    </label>
                    <input
                      type="tel"
                      {...register('newCustomerPhone')}
                      placeholder="10-digit mobile"
                      className="w-full h-10 px-3 border border-slate-200 rounded-lg text-sm font-mono focus:outline-none focus:border-[#0F1D3A]"
                    />
                    {errors.newCustomerPhone && (
                      <p className="mt-1 text-xs text-red-600">
                        {errors.newCustomerPhone.message}
                      </p>
                    )}
                  </div>
                </div>

                {duplicateCustomer && (
                  <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 flex items-center justify-between gap-3 text-xs text-amber-900">
                    <span>
                      Existing customer detected: <strong>{duplicateCustomer.name}</strong> (
                      {duplicateCustomer.phone})
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setValue('customerMode', 'existing');
                        setValue('customerId', duplicateCustomer.id);
                      }}
                      className="px-2.5 py-1 bg-white border border-amber-300 rounded font-medium hover:bg-amber-100"
                    >
                      Use Existing
                    </button>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Address *
                  </label>
                  <input
                    type="text"
                    {...register('newCustomerAddress')}
                    placeholder="Residential address"
                    className="w-full h-10 px-3 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-[#0F1D3A]"
                  />
                  {errors.newCustomerAddress && (
                    <p className="mt-1 text-xs text-red-600">
                      {errors.newCustomerAddress.message}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <ImageUpload
                    label="Customer Photo"
                    value={newCustomerPhotoUrl}
                    onChange={(u) => setValue('newCustomerPhotoUrl', u)}
                    captureMode="user"
                  />
                  <ImageUpload
                    label="ID Proof Photo"
                    value={newCustomerIdProofUrl}
                    onChange={(u) => setValue('newCustomerIdProofUrl', u)}
                    captureMode="environment"
                  />
                </div>
              </div>
            )}
          </section>

          {/* Section 2: Pledge & Item Details */}
          <section className="space-y-4 pb-6 border-b border-slate-200">
            <h3 className="text-sm font-semibold text-[#0F1D3A]">
              2. Pledge &amp; Ornament Details
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Girvi / Pledge Number *
                </label>
                <input
                  type="text"
                  {...register('pledgeNumber')}
                  className="w-full h-10 px-3 border border-slate-200 rounded-lg text-sm font-mono bg-slate-50 focus:bg-white focus:outline-none focus:border-[#0F1D3A]"
                />
                {errors.pledgeNumber && (
                  <p className="mt-1 text-xs text-red-600">{errors.pledgeNumber.message}</p>
                )}
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Pledge Date *
                </label>
                <input
                  type="date"
                  {...register('pledgeDate')}
                  className="w-full h-10 px-3 border border-slate-200 rounded-lg text-sm tabular-nums focus:outline-none focus:border-[#0F1D3A]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Due Date *
                </label>
                <input
                  type="date"
                  {...register('dueDate')}
                  className="w-full h-10 px-3 border border-slate-200 rounded-lg text-sm tabular-nums focus:outline-none focus:border-[#0F1D3A]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Metal Type *
                </label>
                <select
                  value={watch('metalType')}
                  onChange={(e) => handleMetalChange(e.target.value as MetalType)}
                  className="w-full h-10 px-3 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:border-[#0F1D3A]"
                >
                  <option value="Gold">Gold</option>
                  <option value="Silver">Silver</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Purity *
                </label>
                <select
                  {...register('purity')}
                  className="w-full h-10 px-3 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:border-[#0F1D3A]"
                >
                  <option value="24K">24K</option>
                  <option value="22K">22K</option>
                  <option value="20K">20K</option>
                  <option value="18K">18K</option>
                  <option value="925 Silver">925 Silver</option>
                  <option value="999 Silver">999 Silver</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Gross Weight (g) *
                </label>
                <input
                  type="number"
                  step="0.001"
                  {...register('grossWeight')}
                  className="w-full h-10 px-3 border border-slate-200 rounded-lg text-sm tabular-nums focus:outline-none focus:border-[#0F1D3A]"
                />
                {errors.grossWeight && (
                  <p className="mt-1 text-xs text-red-600">{errors.grossWeight.message}</p>
                )}
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Net Weight (g) *
                </label>
                <input
                  type="number"
                  step="0.001"
                  {...register('netWeight')}
                  className="w-full h-10 px-3 border border-slate-200 rounded-lg text-sm tabular-nums focus:outline-none focus:border-[#0F1D3A]"
                />
                {errors.netWeight && (
                  <p className="mt-1 text-xs text-red-600">{errors.netWeight.message}</p>
                )}
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Rate / gram (₹) *
                </label>
                <input
                  type="number"
                  step="1"
                  {...register('ratePerGram')}
                  className="w-full h-10 px-3 border border-slate-200 rounded-lg text-sm tabular-nums focus:outline-none focus:border-[#0F1D3A]"
                />
              </div>
            </div>

            <div className="p-3.5 rounded-lg bg-[#FBF5E6] border border-[#C99A2E]/30 flex items-center justify-between">
              <span className="text-xs font-medium text-[#7B590E]">
                Auto-Calculated Estimated Item Value ({netWeight.toFixed(3)} g × ₹
                {ratePerGram.toLocaleString('en-IN')})
              </span>
              <span className="text-base font-bold text-[#0F1D3A] tabular-nums">
                {formatINR(estimatedValue)}
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className="lg:col-span-2 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Item Type *
                    </label>
                    <input
                      type="text"
                      {...register('itemType')}
                      placeholder="e.g. Gold Necklace, Kada Bangles"
                      className="w-full h-10 px-3 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-[#0F1D3A]"
                    />
                    {errors.itemType && (
                      <p className="mt-1 text-xs text-red-600">{errors.itemType.message}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Identifying Marks *
                    </label>
                    <input
                      type="text"
                      {...register('identifyingMarks')}
                      placeholder="e.g. 916 hallmark, initials, stone color"
                      className="w-full h-10 px-3 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-[#0F1D3A]"
                    />
                    {errors.identifyingMarks && (
                      <p className="mt-1 text-xs text-red-600">
                        {errors.identifyingMarks.message}
                      </p>
                    )}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Item Description *
                  </label>
                  <textarea
                    rows={3}
                    {...register('itemDescription')}
                    placeholder="Detailed ornament count, design, stone weight notes..."
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-[#0F1D3A]"
                  />
                  {errors.itemDescription && (
                    <p className="mt-1 text-xs text-red-600">
                      {errors.itemDescription.message}
                    </p>
                  )}
                </div>
              </div>

              <ImageUpload
                label="Item Photo"
                value={itemPhotoUrl}
                onChange={(u) => setValue('itemPhotoUrl', u)}
                captureMode="environment"
                helperText="Capture or upload pledged item photo"
              />
            </div>
          </section>

          {/* Section 3: Loan Information & Summary */}
          <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-4">
              <h3 className="text-sm font-semibold text-[#0F1D3A]">
                3. Loan Information
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Loan Amount (₹) *
                  </label>
                  <input
                    type="number"
                    step="100"
                    {...register('loanAmount')}
                    className="w-full h-10 px-3 border border-slate-200 rounded-lg text-sm font-semibold tabular-nums focus:outline-none focus:border-[#0F1D3A]"
                  />
                  {errors.loanAmount && (
                    <p className="mt-1 text-xs text-red-600">{errors.loanAmount.message}</p>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Monthly Interest Rate (%) *
                  </label>
                  <input
                    type="number"
                    step="0.05"
                    {...register('monthlyInterestRate')}
                    className="w-full h-10 px-3 border border-slate-200 rounded-lg text-sm tabular-nums focus:outline-none focus:border-[#0F1D3A]"
                  />
                  {errors.monthlyInterestRate && (
                    <p className="mt-1 text-xs text-red-600">
                      {errors.monthlyInterestRate.message}
                    </p>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Interest Start Date *
                  </label>
                  <input
                    type="date"
                    {...register('interestStartDate')}
                    className="w-full h-10 px-3 border border-slate-200 rounded-lg text-sm tabular-nums focus:outline-none focus:border-[#0F1D3A]"
                  />
                </div>
              </div>

              {existingAdvanceBalance > 0 && !editingGirvi && (
                <label className="flex items-start gap-3 p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 cursor-pointer">
                  <input
                    type="checkbox"
                    {...register('adjustAdvance')}
                    className="mt-0.5 rounded border-emerald-400 text-emerald-700 focus:ring-emerald-600"
                  />
                  <div className="text-xs text-emerald-900">
                    <p className="font-semibold flex items-center gap-1.5">
                      <Wallet className="w-3.5 h-3.5" />
                      Customer has {formatINR(existingAdvanceBalance)} advance balance
                    </p>
                    <p className="mt-0.5 text-emerald-800">
                      Automatically adjust {formatINR(advanceToApply)} existing advance against
                      this new Girvi account.
                    </p>
                  </div>
                </label>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Notes / Locker Location
                </label>
                <input
                  type="text"
                  {...register('notes')}
                  placeholder="e.g. Vault Shelf A-14"
                  className="w-full h-10 px-3 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-[#0F1D3A]"
                />
              </div>
            </div>

            <div>
              <FinancialSummary
                title="Pre-Save Financial Summary"
                rows={[
                  {
                    label: 'Estimated Item Value',
                    amount: estimatedValue,
                    tone: 'gold',
                  },
                  {
                    label: 'Sanctioned Loan',
                    amount: loanAmount,
                  },
                  {
                    label: 'Monthly Simple Interest',
                    amount: monthlyInterestPreview,
                    helper: `${monthlyInterestRate}% per completed month`,
                  },
                  ...(advanceToApply > 0
                    ? [
                        {
                          label: 'Advance Adjusted',
                          amount: advanceToApply,
                          tone: 'success' as const,
                        },
                      ]
                    : []),
                ]}
                totalLabel="Net Cash Disbursed"
                totalAmount={Math.max(0, loanAmount - advanceToApply)}
              />
              {estimatedValue > 0 && loanAmount > estimatedValue && (
                <p className="mt-2 text-xs text-amber-700 font-medium">
                  Note: Loan amount exceeds estimated ornament value.
                </p>
              )}
            </div>
          </section>

          <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 text-sm font-medium text-white bg-[#0F1D3A] rounded-lg hover:bg-[#172B54] disabled:opacity-50"
            >
              {editingGirvi ? 'Save Girvi Changes' : 'Create Girvi Account'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
