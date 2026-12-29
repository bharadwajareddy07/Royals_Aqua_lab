import React from 'react';

export default function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
      {Icon && (
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-brand-muted">
          <Icon className="h-6 w-6" />
        </div>
      )}
      <h4 className="text-sm font-semibold text-brand-text">{title}</h4>
      {description && <p className="mt-1 max-w-md text-xs text-brand-muted">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
