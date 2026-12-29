import { db } from '../database/db.js';
import { createId } from '../utils/id.js';

export async function listCustomers(search = '') {
  const all = await db.customers.orderBy('createdAt').reverse().toArray();
  const q = search.trim().toLowerCase();
  if (!q) return all;
  return all.filter(
    (c) =>
      (c.name || '').toLowerCase().includes(q) ||
      (c.village || '').toLowerCase().includes(q) ||
      (c.phone || '').toLowerCase().includes(q) ||
      (c.id || '').toLowerCase().includes(q)
  );
}

export async function getCustomer(id) {
  if (!id) return null;
  return db.customers.get(id);
}

export async function findDuplicatePhone(phone, excludeId = null) {
  const cleaned = String(phone || '').replace(/\D+/g, '');
  if (!cleaned) return null;
  const all = await db.customers.toArray();
  return (
    all.find((c) => {
      if (excludeId && c.id === excludeId) return false;
      return String(c.phone || '').replace(/\D+/g, '') === cleaned;
    }) || null
  );
}

export async function createCustomer(data) {
  const now = new Date().toISOString();
  const customer = {
    id: data.id || createId('cust'),
    name: String(data.name || '').trim(),
    village: String(data.village || '').trim(),
    phone: String(data.phone || '').trim(),
    address: String(data.address || '').trim(),
    createdAt: now,
    updatedAt: now,
  };
  await db.customers.add(customer);
  return customer;
}

export async function updateCustomer(id, data) {
  const existing = await db.customers.get(id);
  if (!existing) throw new Error('Customer not found.');
  const updated = {
    ...existing,
    name: String(data.name ?? existing.name).trim(),
    village: String(data.village ?? existing.village).trim(),
    phone: String(data.phone ?? existing.phone).trim(),
    address: String(data.address ?? existing.address).trim(),
    updatedAt: new Date().toISOString(),
  };
  await db.customers.put(updated);
  return updated;
}

export async function deleteCustomer(id) {
  const reportsCount = await db.reports.where('customerId').equals(id).count();
  await db.customers.delete(id);
  return { deletedId: id, linkedReports: reportsCount };
}

export async function getCustomerReports(customerId) {
  return db.reports.where('customerId').equals(customerId).reverse().sortBy('analysisDate');
}
