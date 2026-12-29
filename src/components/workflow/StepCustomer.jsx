import React from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowRight } from 'lucide-react';

const customerSchema = z.object({
  name: z.string().trim().min(1, 'Customer name is required'),
  village: z.string().trim().min(1, 'Village is required'),
  phone: z.string().trim().min(6, 'Enter a valid phone number'),
  analysisDate: z.string().min(1, 'Analysis date is required'),
  remarks: z.string().optional(),
});

export default function StepCustomer({ value, onSaveNext }) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(customerSchema),
    defaultValues: {
      name: value.name || '',
      village: value.village || '',
      phone: value.phone || '',
      analysisDate: value.analysisDate || new Date().toISOString().slice(0, 10),
      remarks: value.remarks || '',
    },
  });

  const onSubmit = (data) => {
    onSaveNext(data);
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="card mx-auto max-w-2xl p-6 sm:p-8">
      <div className="mb-6">
        <h2 className="text-lg font-semibold text-navy">Customer &amp; Sample Details</h2>
        <p className="mt-1 text-xs text-brand-muted">
          These details appear at the top of the Water Analysis Report PDF. Nothing is saved to a server or browser storage.
        </p>
      </div>

      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="label-text">Customer Name *</label>
            <input
              type="text"
              {...register('name')}
              className="input-field"
              placeholder="e.g., Srinivasa Rao"
            />
            {errors.name && <p className="mt-1 text-xs text-brand-error">{errors.name.message}</p>}
          </div>

          <div>
            <label className="label-text">Analysis Date *</label>
            <input type="date" {...register('analysisDate')} className="input-field" />
            {errors.analysisDate && (
              <p className="mt-1 text-xs text-brand-error">{errors.analysisDate.message}</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="label-text">Village *</label>
            <input
              type="text"
              {...register('village')}
              className="input-field"
              placeholder="e.g., Bhimavaram"
            />
            {errors.village && (
              <p className="mt-1 text-xs text-brand-error">{errors.village.message}</p>
            )}
          </div>

          <div>
            <label className="label-text">Phone Number *</label>
            <input
              type="text"
              {...register('phone')}
              className="input-field"
              placeholder="e.g., 8331029365"
            />
            {errors.phone && (
              <p className="mt-1 text-xs text-brand-error">{errors.phone.message}</p>
            )}
          </div>
        </div>

        <div>
          <label className="label-text">Remarks &amp; Recommendations (Optional)</label>
          <textarea
            rows={3}
            {...register('remarks')}
            className="input-field"
            placeholder="You can also add or edit remarks during the final preview step."
          />
        </div>
      </div>

      <div className="mt-6 flex justify-end border-t border-brand-border pt-4">
        <button type="submit" className="btn-primary">
          Continue to Readings
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </form>
  );
}
