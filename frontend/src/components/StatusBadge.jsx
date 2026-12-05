import React from 'react';

const STATUS_STYLES = {
  weakness: 'bg-rose-500/15 text-rose-300 ring-rose-500/30',
  developing: 'bg-amber-500/15 text-amber-300 ring-amber-500/30',
  promising: 'bg-[#35C8E8]/15 text-[#7AE0F5] ring-[#35C8E8]/35',
  strength: 'bg-emerald-500/15 text-emerald-300 ring-emerald-500/30',
  insufficient_data: 'bg-[#1B2740] text-[#96A6C8] ring-[#2E4068]',
  High: 'bg-rose-500/15 text-rose-300 ring-rose-500/30',
  Medium: 'bg-amber-500/15 text-amber-300 ring-amber-500/30',
  Low: 'bg-[#397BFF]/15 text-[#7AA7FF] ring-[#397BFF]/35',
  Easy: 'bg-emerald-500/15 text-emerald-300 ring-emerald-500/30',
  Hard: 'bg-violet-500/15 text-violet-300 ring-violet-500/35',
};

export default function StatusBadge({ variant, children }) {
  const style =
    STATUS_STYLES[variant] || 'bg-[#1B2740] text-[#96A6C8] ring-[#2E4068]';

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ${style}`}
    >
      {children}
    </span>
  );
}
