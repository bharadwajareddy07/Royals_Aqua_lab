import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Plus, Search, Pencil, Trash2, Users, Eye, Phone, MapPin, FileText } from 'lucide-react';
import {
  listCustomers,
  createCustomer,
  updateCustomer,
  deleteCustomer,
  findDuplicatePhone,
  getCustomerReports,
} from '../services/customerService.js';
import { formatDate } from '../utils/format.js';
import { useToast } from '../hooks/useToast.jsx';
import Modal from '../components/common/Modal.jsx';
import ConfirmDialog from '../components/common/ConfirmDialog.jsx';
import EmptyState from '../components/common/EmptyState.jsx';
import StatusBadge from '../components/common/StatusBadge.jsx';
import LoadingSpinner from '../components/common/LoadingSpinner.jsx';

const customerSchema = z.object({
  name: z.string().trim().min(2, 'Customer name is required'),
  village: z.string().trim().min(2, 'Village is required'),
  phone: z.string().trim().min(6, 'Enter a valid phone number'),
  address: z.string().trim().optional(),
});

export default function Customers() {
  const toast = useToast();
  const navigate = useNavigate();

  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [dupPrompt, setDupPrompt] = useState(null);
  const [viewing, setViewing] = useState(null);
  const [viewingReports, setViewingReports] = useState([]);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(customerSchema),
    defaultValues: { name: '', village: '', phone: '', address: '' },
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await listCustomers(search);
      setCustomers(data);
    } catch (err) {
      toast.error(err.message || 'Could not load customers.');
    } finally {
      setLoading(false);
    }
  }, [search, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    reset({ name: '', village: '', phone: '', address: '' });
    setModalOpen(true);
  };

  const openEdit = (cust) => {
    setEditing(cust);
    reset({
      name: cust.name || '',
      village: cust.village || '',
      phone: cust.phone || '',
      address: cust.address || '',
    });
    setModalOpen(true);
  };

  const persistCustomer = async (values) => {
    if (editing) {
      await updateCustomer(editing.id, values);
      toast.success('Customer updated.');
    } else {
      await createCustomer(values);
      toast.success('Customer added.');
    }
    setModalOpen(false);
    setDupPrompt(null);
    await load();
  };

  const onSubmit = async (values) => {
    try {
      const duplicate = await findDuplicatePhone(values.phone, editing?.id || null);
      if (duplicate) {
        setDupPrompt({ duplicate, values });
        return;
      }
      await persistCustomer(values);
    } catch (err) {
      toast.error(err.message || 'Failed to save customer.');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      const res = await deleteCustomer(deleteTarget.id);
      toast.success(
        res.linkedReports > 0
          ? `Customer deleted (${res.linkedReports} existing reports preserved).`
          : 'Customer deleted.'
      );
      setDeleteTarget(null);
      await load();
    } catch (err) {
      toast.error(err.message || 'Failed to delete customer.');
    }
  };

  const openDetails = async (cust) => {
    setViewing(cust);
    const reps = await getCustomerReports(cust.id);
    setViewingReports(reps);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-navy">Customers</h2>
          <p className="text-xs text-brand-muted">
            Manage farmers and aquaculture clients saved locally in your browser.
          </p>
        </div>
        <button type="button" onClick={openCreate} className="btn-primary">
          <Plus className="h-4 w-4" />
          Add Customer
        </button>
      </div>

      <div className="card overflow-hidden">
        <div className="border-b border-brand-border p-4">
          <div className="relative max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-muted" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, village, or phone..."
              className="input-field pl-9"
            />
          </div>
        </div>

        {loading ? (
          <LoadingSpinner label="Loading customers..." />
        ) : customers.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No customers found"
            description="Add a customer to quickly link them to water analysis reports."
            action={
              <button type="button" onClick={openCreate} className="btn-primary">
                <Plus className="h-4 w-4" />
                Add First Customer
              </button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-sm">
              <thead className="border-b border-brand-border bg-slate-50 text-xs font-semibold uppercase tracking-wide text-brand-muted">
                <tr>
                  <th className="px-4 py-3">Customer Name</th>
                  <th className="px-4 py-3">Village</th>
                  <th className="px-4 py-3">Phone</th>
                  <th className="px-4 py-3">Created</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-border">
                {customers.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-medium text-brand-text">{c.name}</td>
                    <td className="px-4 py-3 text-brand-muted">{c.village}</td>
                    <td className="px-4 py-3 text-brand-text">{c.phone}</td>
                    <td className="px-4 py-3 text-brand-muted">{formatDate(c.createdAt)}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openDetails(c)}
                          className="rounded-lg border border-brand-border p-1.5 text-brand-blue hover:bg-sky-50"
                          title="View details & history"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(c)}
                          className="rounded-lg border border-brand-border p-1.5 text-slate-600 hover:bg-slate-100"
                          title="Edit customer"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(c)}
                          className="rounded-lg border border-brand-border p-1.5 text-brand-error hover:bg-red-50"
                          title="Delete customer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add/Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Customer' : 'Add New Customer'}
        size="md"
        footer={
          <>
            <button type="button" className="btn-secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button
              type="submit"
              form="customer-form"
              disabled={isSubmitting}
              className="btn-primary"
            >
              {editing ? 'Save Changes' : 'Create Customer'}
            </button>
          </>
        }
      >
        <form id="customer-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="label-text">Customer Name *</label>
            <input type="text" {...register('name')} className="input-field" placeholder="e.g., Srinivasa Rao" />
            {errors.name && <p className="mt-1 text-xs text-brand-error">{errors.name.message}</p>}
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="label-text">Village *</label>
              <input type="text" {...register('village')} className="input-field" placeholder="e.g., Bhimavaram" />
              {errors.village && <p className="mt-1 text-xs text-brand-error">{errors.village.message}</p>}
            </div>
            <div>
              <label className="label-text">Phone Number *</label>
              <input type="text" {...register('phone')} className="input-field" placeholder="e.g., 9876543210" />
              {errors.phone && <p className="mt-1 text-xs text-brand-error">{errors.phone.message}</p>}
            </div>
          </div>
          <div>
            <label className="label-text">Address (Optional)</label>
            <textarea rows={2} {...register('address')} className="input-field" placeholder="Farm location or landmark" />
          </div>
        </form>
      </Modal>

      {/* Customer Details & Report History */}
      <Modal
        open={Boolean(viewing)}
        onClose={() => setViewing(null)}
        title={viewing?.name || 'Customer Details'}
        subtitle={viewing ? `ID: ${viewing.id}` : ''}
        size="lg"
        footer={
          <>
            <button type="button" className="btn-secondary" onClick={() => setViewing(null)}>
              Close
            </button>
            <button
              type="button"
              className="btn-primary"
              onClick={() => {
                const cid = viewing.id;
                setViewing(null);
                navigate(`/new-analysis?customerId=${encodeURIComponent(cid)}`);
              }}
            >
              <Plus className="h-4 w-4" />
              New Report for Customer
            </button>
          </>
        }
      >
        {viewing && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 gap-3 rounded-lg border border-brand-border bg-slate-50 p-4 text-sm sm:grid-cols-3">
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-brand-blue" />
                <span>{viewing.village}</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-brand-green" />
                <span>{viewing.phone}</span>
              </div>
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-brand-muted" />
                <span>{viewingReports.length} report(s)</span>
              </div>
            </div>
            {viewing.address && (
              <p className="text-sm text-brand-muted">
                <strong className="text-brand-text">Address:</strong> {viewing.address}
              </p>
            )}

            <div>
              <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-brand-muted">
                Report History
              </h4>
              {viewingReports.length === 0 ? (
                <p className="rounded-lg border border-dashed border-brand-border p-6 text-center text-xs text-brand-muted">
                  No reports recorded for this customer yet.
                </p>
              ) : (
                <div className="divide-y divide-brand-border rounded-lg border border-brand-border">
                  {viewingReports.map((r) => (
                    <div key={r.id} className="flex items-center justify-between px-4 py-3 text-sm">
                      <div>
                        <div className="font-semibold text-navy">{r.reportNumber}</div>
                        <div className="text-xs text-brand-muted">{formatDate(r.analysisDate)}</div>
                      </div>
                      <div className="flex items-center gap-3">
                        <StatusBadge status={r.status} />
                        <button
                          type="button"
                          onClick={() => {
                            setViewing(null);
                            navigate(`/reports/${r.id}`);
                          }}
                          className="btn-secondary py-1 text-xs"
                        >
                          Open
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Duplicate phone confirmation */}
      <ConfirmDialog
        open={Boolean(dupPrompt)}
        title="Duplicate Phone Number Found"
        variant="primary"
        confirmLabel="Save Anyway"
        message={
          dupPrompt
            ? `Customer "${dupPrompt.duplicate.name}" (${dupPrompt.duplicate.village}) already uses phone number ${dupPrompt.duplicate.phone}. Do you still want to save this record?`
            : ''
        }
        onCancel={() => setDupPrompt(null)}
        onConfirm={() => dupPrompt && persistCustomer(dupPrompt.values)}
      />

      {/* Delete confirmation */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Customer"
        confirmLabel="Delete"
        message={`Are you sure you want to delete "${deleteTarget?.name}"? Existing reports linked to this customer will remain accessible with their saved snapshot details.`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
