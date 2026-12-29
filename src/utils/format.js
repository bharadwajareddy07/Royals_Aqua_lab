import { format, parseISO, isValid } from 'date-fns';

export function formatDate(value, pattern = 'dd/MM/yyyy') {
  if (!value) return '—';
  const date = value instanceof Date ? value : parseISO(String(value));
  if (!isValid(date)) return String(value);
  return format(date, pattern);
}

export function formatDateTime(value) {
  if (!value) return '—';
  const date = value instanceof Date ? value : parseISO(String(value));
  if (!isValid(date)) return String(value);
  return format(date, 'dd/MM/yyyy HH:mm');
}

export function formatFileSize(bytes) {
  if (!bytes && bytes !== 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function todayIsoDate() {
  return format(new Date(), 'yyyy-MM-dd');
}
