import { useEffect, useMemo } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, X } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { ImageUpload } from '@/src/components/shared/ImageUpload';
import { useGirviStore } from '@/src/hooks/useGirviStore';
import type { Customer } from '@/src/types';
import { normalizePhoneDigits } from '@/src/utils/formatters';

const customerSchema = z.object({
  name: z.string().trim().min(2, 'Customer name must be at least 2 characters'),
  phone: z
    .string()
    .trim()
    .refine(
      (val) => normalizePhoneDigits(val).length === 10,
      'Enter a valid 10-digit mobile number'
    ),
  address: z.string().trim().min(4, 'Address is required'),
  idProofType: z.string().optional(),
  photoUrl: z.string().optional(),
  idProofUrl: z.string().optional(),
  notes: z.string().optional(),
});

type CustomerFormValues = z.infer<typeof customerSchema>;

interface CustomerFormModalProps {
  open: boolean;
  onClose: () => void;
  editingCustomer?: Customer | null;
  onSaved?: (customer: Customer) => void;
}

export function CustomerFormModal({
  open,
  onClose,
  editingCustomer,
  onSaved,
}: CustomerFormModalProps) {
  const { customers, addCustomer, updateCustomer, navigate } = useGirviStore();

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CustomerFormValues>({
    resolver: zodResolver(customerSchema),
    defaultValues: {
      name: '',
      phone: '',
      address: '',
      idProofType: 'Aadhaar Card',
      photoUrl: undefined,
      idProofUrl: undefined,
      notes: '',
    },
  });

  useEffect(() => {
    if (open) {
      if (editingCustomer) {
        reset({
          name: editingCustomer.name,
          phone: editingCustomer.phone,
          address: editingCustomer.address,
          idProofType: editingCustomer.idProofType || 'Aadhaar Card',
          photoUrl: editingCustomer.photoUrl,
          idProofUrl: editingCustomer.idProofUrl,
          notes: editingCustomer.notes || '',
        });
      } else {
        reset({
          name: '',
          phone: '',
          address: '',
          idProofType: 'Aadhaar Card',
          photoUrl: undefined,
          idProofUrl: undefined,
          notes: '',
        });
      }
    }
  }, [open, editingCustomer, reset]);

  const phoneValue = watch('phone');
  const photoUrl = watch('photoUrl');
  const idProofUrl = watch('idProofUrl');

  // Existing customer detection by normalized 10-digit mobile
  const duplicateCustomer = useMemo(() => {
    const digits = normalizePhoneDigits(phoneValue || '');
    if (digits.length < 10) return null;
    return (
      customers.find(
        (c) =>
          normalizePhoneDigits(c.phone) === digits &&
          c.id !== editingCustomer?.id
      ) || null
    );
  }, [phoneValue, customers, editingCustomer]);

  if (!open) return null;

  const onSubmit = async (values: CustomerFormValues) => {
    const cleanPhone = normalizePhoneDigits(values.phone);
    if (editingCustomer) {
      await updateCustomer(editingCustomer.id, {
        ...values,
        phone: cleanPhone,
      });
      onSaved?.({ ...editingCustomer, ...values, phone: cleanPhone });
    } else {
      const created = await addCustomer({
        name: values.name,
        phone: cleanPhone,
        address: values.address,
        idProofType: values.idProofType,
        photoUrl: values.photoUrl,
        idProofUrl: values.idProofUrl,
        notes: values.notes,
      });
      onSaved?.(created);
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="customer-modal-title"
    >
      <div className="w-full max-w-2xl max-h-[92vh] overflow-y-auto bg-white rounded-xl border border-slate-200 shadow-xl">
        <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 bg-white border-b border-slate-200">
          <div>
            <h2 id="customer-modal-title" className="text-base font-semibold text-[#0F1D3A]">
              {editingCustomer ? 'Edit Customer' : 'Add New Customer'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Enter customer contact details and KYC documents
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

        <form onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Full Name *
              </label>
              <input
                type="text"
                {...register('name')}
                placeholder="e.g. Ramesh Kulkarni"
                className="w-full h-10 px-3 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-[#0F1D3A]"
              />
              {errors.name && (
                <p className="mt-1 text-xs text-red-600">{errors.name.message}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Mobile Number *
              </label>
              <input
                type="tel"
                {...register('phone')}
                placeholder="10-digit mobile number"
                className="w-full h-10 px-3 border border-slate-200 rounded-lg text-sm font-mono focus:outline-none focus:border-[#0F1D3A]"
              />
              {errors.phone && (
                <p className="mt-1 text-xs text-red-600">{errors.phone.message}</p>
              )}
            </div>
          </div>

          {duplicateCustomer && (
            <div className="p-3.5 rounded-lg bg-amber-50 border border-amber-200 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <div className="text-xs text-amber-900">
                  <p className="font-semibold">Existing customer detected</p>
                  <p className="mt-0.5">
                    {duplicateCustomer.name} ({duplicateCustomer.phone}) is already registered.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  navigate('customer-detail', { customerId: duplicateCustomer.id });
                }}
                className="px-3 py-1.5 bg-white border border-amber-300 rounded-lg text-xs font-medium text-amber-900 hover:bg-amber-100 whitespace-nowrap shrink-0"
              >
                Open Existing Profile
              </button>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Residential Address *
            </label>
            <textarea
              rows={2}
              {...register('address')}
              placeholder="House no, street, town, pincode"
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-[#0F1D3A]"
            />
            {errors.address && (
              <p className="mt-1 text-xs text-red-600">{errors.address.message}</p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                ID Proof Type
              </label>
              <select
                {...register('idProofType')}
                className="w-full h-10 px-3 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:border-[#0F1D3A]"
              >
                <option value="Aadhaar Card">Aadhaar Card</option>
                <option value="PAN Card">PAN Card</option>
                <option value="Voter ID">Voter ID</option>
                <option value="Driving License">Driving License</option>
                <option value="Passport">Passport</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Notes (Optional)
              </label>
              <input
                type="text"
                {...register('notes')}
                placeholder="Reference or remarks"
                className="w-full h-10 px-3 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-[#0F1D3A]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <ImageUpload
              label="Customer Photo"
              value={photoUrl}
              onChange={(url) => setValue('photoUrl', url)}
              captureMode="user"
              helperText="Upload portrait or capture via camera"
            />
            <ImageUpload
              label="ID Proof Photo"
              value={idProofUrl}
              onChange={(url) => setValue('idProofUrl', url)}
              captureMode="environment"
              helperText="Upload Aadhaar / PAN / ID photo"
            />
          </div>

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
              {editingCustomer ? 'Save Changes' : 'Add Customer'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
