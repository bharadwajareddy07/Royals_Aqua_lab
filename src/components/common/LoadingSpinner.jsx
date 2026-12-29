import React from 'react';
import { Loader2 } from 'lucide-react';

export default function LoadingSpinner({ label = 'Loading...' }) {
  return (
    <div className="flex items-center justify-center gap-2 py-12 text-sm text-brand-muted">
      <Loader2 className="h-5 w-5 animate-spin text-brand-blue" />
      <span>{label}</span>
    </div>
  );
}
