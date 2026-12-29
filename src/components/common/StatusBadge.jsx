import React from 'react';

const STATUS_MAP = {
  excel: 'bg-[#f1e5e5] text-[#49252F] border-[#e5d8da]',
  manual: 'bg-[#f8f5f3] text-[#7A656B] border-[#e5d8da]',
  calculated: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  edited: 'bg-amber-50 text-amber-800 border-amber-200',
};

export default function StatusBadge({ status, label }) {
  const cls = STATUS_MAP[status] || 'bg-[#f8f5f3] text-[#7A656B] border-[#e5d8da]';
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${cls}`}>
      {label || status}
    </span>
  );
}
