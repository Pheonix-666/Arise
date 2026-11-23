'use client';

import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export interface CalendarHeatmapProps {
  year: number;
  month: number; // 1-12
  activeDays: string[]; // 'YYYY-MM-DD'
  selectedDate?: string;
  onSelectDate?: (date: string) => void;
  onMonthChange?: (year: number, month: number) => void;
}

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const WEEKDAY_NAMES = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

export default function CalendarHeatmap({
  year,
  month,
  activeDays,
  selectedDate,
  onSelectDate,
  onMonthChange,
}: CalendarHeatmapProps) {
  const activeSet = new Set(activeDays);
  const totalDays = new Date(year, month, 0).getDate();
  const firstDayOfWeek = new Date(year, month - 1, 1).getDay(); // 0 = Sunday

  const handlePrevMonth = () => {
    if (!onMonthChange) return;
    if (month === 1) onMonthChange(year - 1, 12);
    else onMonthChange(year, month - 1);
  };

  const handleNextMonth = () => {
    if (!onMonthChange) return;
    if (month === 12) onMonthChange(year + 1, 1);
    else onMonthChange(year, month + 1);
  };

  const pad = (n: number) => String(n).padStart(2, '0');

  // Build grid items: empty prefix cells + day cells
  const blanks = Array.from({ length: firstDayOfWeek });
  const days = Array.from({ length: totalDays }, (_, i) => i + 1);

  return (
    <div className="cyber-panel p-3" style={{ width: '100%' }}>
      {/* Header with Navigation */}
      <div className="flex items-center justify-between mb-3">
        <button
          type="button"
          onClick={handlePrevMonth}
          className="p-2 text-gray-400 hover:text-white transition-colors"
          style={{ minWidth: 44, minHeight: 44 }}
          aria-label="Previous month"
        >
          <ChevronLeft size={18} />
        </button>

        <span
          className="font-mono text-sm font-bold tracking-wider"
          style={{ color: 'var(--cyan-primary, #00f2ff)' }}
        >
          {MONTH_NAMES[month - 1].toUpperCase()} {year}
        </span>

        <button
          type="button"
          onClick={handleNextMonth}
          className="p-2 text-gray-400 hover:text-white transition-colors"
          style={{ minWidth: 44, minHeight: 44 }}
          aria-label="Next month"
        >
          <ChevronRight size={18} />
        </button>
      </div>

      {/* Weekday headers */}
      <div className="grid grid-cols-7 gap-1 mb-1 text-center">
        {WEEKDAY_NAMES.map((w, idx) => (
          <span
            key={idx}
            className="text-xs font-mono text-gray-400 select-none"
            aria-hidden="true"
          >
            {w}
          </span>
        ))}
      </div>

      {/* Days grid */}
      <div className="grid grid-cols-7 gap-1 text-center" role="grid" aria-label="Training calendar">
        {blanks.map((_, idx) => (
          <div key={`blank-${idx}`} className="w-full aspect-square" />
        ))}

        {days.map((d) => {
          const dateStr = `${year}-${pad(month)}-${pad(d)}`;
          const isActive = activeSet.has(dateStr);
          const isSelected = selectedDate === dateStr;

          return (
            <button
              key={dateStr}
              type="button"
              onClick={() => onSelectDate?.(dateStr)}
              className={`w-full aspect-square flex flex-col items-center justify-center rounded text-xs font-mono transition-all ${
                isSelected
                  ? 'border border-[var(--cyan-primary,#00f2ff)] bg-[rgba(0,242,255,0.2)] text-white shadow-[0_0_8px_rgba(0,242,255,0.4)]'
                  : isActive
                  ? 'bg-[rgba(0,242,255,0.12)] text-[var(--cyan-primary,#00f2ff)] border border-[rgba(0,242,255,0.3)]'
                  : 'text-gray-400 hover:bg-white/5'
              }`}
              style={{ minHeight: 36 }}
              aria-label={`${dateStr}: ${isActive ? 'Gate cleared' : 'Rest day'}`}
              aria-selected={isSelected}
            >
              <span>{d}</span>
              {isActive && (
                <span
                  className="w-1 h-1 rounded-full mt-0.5"
                  style={{ backgroundColor: 'var(--cyan-primary, #00f2ff)' }}
                />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
