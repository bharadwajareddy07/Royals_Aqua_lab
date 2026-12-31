import React from 'react';
import { ArrowRight, Droplets } from 'lucide-react';

export default function LandingView({ onStart }) {
  return (
    <div className="mx-auto flex max-w-3xl flex-col items-center px-4 py-14 text-center sm:py-24">
      <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-navy text-white">
        <Droplets className="h-6 w-6 text-[#f1e5e5]" />
      </div>

      <h1 className="text-3xl font-bold tracking-tight text-navy sm:text-4xl">
        Water Analysis Calculator
      </h1>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-brand-muted">
        Enter or upload readings, verify results, and download your report PDF.
      </p>

      <button type="button" onClick={onStart} className="btn-primary mt-7 px-7 py-2.5 text-sm">
        Start Analysis
        <ArrowRight className="h-4 w-4" />
      </button>
    </div>
  );
}
