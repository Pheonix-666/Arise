'use client';

import React from 'react';

export interface MetricCardProps {
  label: string;
  value: string | number;
  highlight?: boolean;
}

export default function MetricCard({ label, value, highlight }: MetricCardProps) {
  return (
    <div
      className={`p-2.5 rounded border text-center ${
        highlight
          ? 'bg-[rgba(0,242,255,0.08)] border-[rgba(0,242,255,0.3)]'
          : 'bg-white/5 border-white/10'
      }`}
    >
      <div className="text-[10px] font-mono text-gray-400">{label}</div>
      <div
        className={`text-sm font-mono font-bold mt-0.5 ${
          highlight ? 'text-[var(--cyan-primary,#00f2ff)]' : 'text-white'
        }`}
      >
        {value}
      </div>
    </div>
  );
}
