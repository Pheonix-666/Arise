'use client';

import React from 'react';
import { ShieldAlert } from 'lucide-react';

export const MartialDisclaimer: React.FC = () => {
  return (
    <div className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-950/40 border border-amber-500/30 text-amber-200/90 text-xs mb-4">
      <ShieldAlert className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
      <p className="leading-relaxed">
        <strong className="text-amber-300 uppercase tracking-wider block font-semibold">
          Combat Assistant Notice:
        </strong>
        ARISE is a cadence timer and conditioning assistant, not a martial arts instructor. Always warm up thoroughly and drill within your personal mobility limits.
      </p>
    </div>
  );
};
