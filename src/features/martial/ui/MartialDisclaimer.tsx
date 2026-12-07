'use client';

import React, { useState } from 'react';
import { ShieldAlert, X } from 'lucide-react';

export const MartialDisclaimer: React.FC = () => {
  const [dismissed, setDismissed] = useState(false);

  if (dismissed) return null;

  return (
    <div className="ma-disclaimer">
      <div className="ma-disclaimer-left">
        <ShieldAlert size={16} style={{ color: '#fbbf24', flexShrink: 0 }} />
        <span>
          Training assistant only, not an instructor. Train within safe mobility limits.
        </span>
      </div>
      <button
        type="button"
        onClick={() => setDismissed(true)}
        className="ma-disclaimer-close"
        aria-label="Dismiss disclaimer"
      >
        <X size={15} />
      </button>
    </div>
  );
};
