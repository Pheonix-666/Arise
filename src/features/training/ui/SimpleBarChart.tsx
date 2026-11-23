'use client';

import React from 'react';

export interface BarChartItem {
  label: string;
  value: number;
  displayValue?: string;
  color?: string;
}

export interface SimpleBarChartProps {
  items: BarChartItem[];
  maxHeight?: number;
  emptyMessage?: string;
}

export default function SimpleBarChart({
  items,
  maxHeight = 120,
  emptyMessage = 'No activity recorded.',
}: SimpleBarChartProps) {
  if (items.length === 0 || items.every((i) => i.value === 0)) {
    return (
      <div style={{ padding: '16px 0', textAlign: 'center', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontSize: '0.74rem' }}>
        {emptyMessage}
      </div>
    );
  }

  const maxValue = Math.max(...items.map((i) => i.value), 1);

  return (
    <div style={{ width: '100%', paddingTop: '8px' }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
          gap: '6px',
          height: `${maxHeight}px`,
          borderBottom: '1px solid var(--border-dim)',
          paddingBottom: '4px',
        }}
      >
        {items.map((item, idx) => {
          const heightPercent = Math.max(4, Math.round((item.value / maxValue) * 100));
          const barColor = item.color || 'var(--cyan-primary)';

          return (
            <div
              key={`${item.label}-${idx}`}
              style={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'flex-end',
                height: '100%',
              }}
            >
              {item.value > 0 && (
                <span
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.6rem',
                    color: 'var(--text-dim)',
                    marginBottom: '2px',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {item.displayValue || item.value}
                </span>
              )}
              <div
                style={{
                  width: '100%',
                  maxWidth: '24px',
                  height: `${heightPercent}%`,
                  background: item.value > 0 ? barColor : 'rgba(255,255,255,0.06)',
                  borderRadius: '3px 3px 0 0',
                  boxShadow: item.value > 0 ? `0 0 8px ${barColor}` : 'none',
                  transition: 'height 0.25s ease',
                }}
              />
            </div>
          );
        })}
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '6px', gap: '6px' }}>
        {items.map((item, idx) => (
          <div
            key={`lbl-${item.label}-${idx}`}
            style={{
              flex: 1,
              textAlign: 'center',
              fontFamily: 'var(--font-mono)',
              fontSize: '0.62rem',
              color: 'var(--text-muted)',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {item.label}
          </div>
        ))}
      </div>
    </div>
  );
}
