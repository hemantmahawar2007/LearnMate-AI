import React from 'react';
import { Info } from 'lucide-react';

export default function DemoBanner({ message }) {
  if (!message) return null;

  return (
    <div
      role="status"
      className="mb-6 flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-100"
    >
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
      <div>
        <span className="font-semibold text-amber-300">DEMO MODE ACTIVE: </span>
        <span className="text-amber-100/90">{message}</span>
      </div>
    </div>
  );
}
