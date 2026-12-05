import React from 'react';

const STATUS_STYLES = {
  weakness: 'bg-rose-500/15 text-rose-300 ring-rose-500/30',
  developing: 'bg-amber-500/15 text-amber-300 ring-amber-500/30',
  promising: 'bg-sky-500/15 text-sky-300 ring-sky-500/30',
  strength: 'bg-emerald-500/15 text-emerald-300 ring-emerald-500/30',
  insufficient_data: 'bg-slate-700/50 text-slate-300 ring-slate-600/60',
  High: 'bg-rose-500/15 text-rose-300 ring-rose-500/30',
  Medium: 'bg-amber-500/15 text-amber-300 ring-amber-500/30',
  Low: 'bg-blue-500/15 text-blue-300 ring-blue-500/30',
  Easy: 'bg-emerald-500/15 text-emerald-300 ring-emerald-500/30',
  Hard: 'bg-violet-500/15 text-violet-300 ring-violet-500/30',
};

export default function StatusBadge({ variant, children }) {
  const style =
    STATUS_STYLES[variant] || 'bg-slate-800 text-slate-300 ring-slate-700';

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ${style}`}
    >
      {children}
    </span>
  );
}
