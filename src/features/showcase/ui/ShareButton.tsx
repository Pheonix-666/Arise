'use client';

import React from 'react';
import { Share2 } from 'lucide-react';

export interface ShareButtonProps {
  onClick: () => void;
  label?: string;
  className?: string;
  style?: React.CSSProperties;
  ariaLabel?: string;
}

export default function ShareButton({
  onClick,
  label = 'SHARE',
  className = '',
  style,
  ariaLabel = 'Share achievement card',
}: ShareButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`btn-cyber-outline quest-touch-btn ${className}`}
      style={{
        minHeight: '44px',
        padding: '0 14px',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '6px',
        fontSize: '0.76rem',
        fontFamily: 'var(--font-mono)',
        fontWeight: 800,
        letterSpacing: '0.5px',
        borderRadius: '6px',
        cursor: 'pointer',
        ...style,
      }}
      aria-label={ariaLabel}
    >
      <Share2 size={15} />
      <span>{label}</span>
    </button>
  );
}
