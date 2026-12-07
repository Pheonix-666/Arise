'use client';

import React, { useState, useMemo } from 'react';
import { Quest } from '@/types';
import {
  computeProductivityStats,
  getQuestsForDate,
  getLocalDateString,
} from '@/utils/questLogic';
import { ChevronLeft, ChevronRight, Calendar, BarChart3, CheckCircle2, Plus } from 'lucide-react';

interface MonthlyPlannerPanelProps {
  quests: Quest[];
  onScheduleDate: (dateStr: string) => void;
  onCompleteQuest: (quest: Quest) => void;
}

const WEEKDAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];

export default function MonthlyPlannerPanel({
  quests,
  onScheduleDate,
  onCompleteQuest,
}: MonthlyPlannerPanelProps) {
  const todayStr = getLocalDateString();
  const [viewDate, setViewDate] = useState(() => new Date());
  const [selectedDate, setSelectedDate] = useState(todayStr);

  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const monthLabel = viewDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  const stats = useMemo(() => computeProductivityStats(quests), [quests]);
  const dayQuests = useMemo(
    () => getQuestsForDate(quests, selectedDate),
    [quests, selectedDate]
  );

  const calendarCells = useMemo(() => {
    const firstDay = new Date(year, month, 1);
    const startOffset = (firstDay.getDay() + 6) % 7; // Monday = 0
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: Array<{ day: number; dateStr: string } | null> = [];
    for (let i = 0; i < startOffset; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      const mm = String(month + 1).padStart(2, '0');
      const dd = String(d).padStart(2, '0');
      cells.push({ day: d, dateStr: `${year}-${mm}-${dd}` });
    }
    return cells;
  }, [year, month]);

  const shiftMonth = (delta: number) => {
    setViewDate((prev) => new Date(prev.getFullYear(), prev.getMonth() + delta, 1));
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* Productivity Statistics Strip */}
      <div className="cyber-panel" style={{ padding: 14, borderRadius: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontFamily: 'var(--font-mono)', fontSize: 12, fontWeight: 700, color: 'var(--cyan-primary)', marginBottom: 10 }}>
          <BarChart3 size={14} /> PRODUCTIVITY METRICS
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8, textAlign: 'center', marginBottom: 12 }}>
          <div style={{ padding: 8, borderRadius: 8, background: 'rgba(0,0,0,0.45)', border: '1px solid rgba(255,255,255,0.06)' }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 16, fontWeight: 800, color: '#fff' }}>{stats.completionRate}%</div>
            <div style={{ fontSize: 10, color: 'var(--text-dim)' }}>Rate</div>
          </div>
          <div style={{ padding: 8, borderRadius: 8, background: 'rgba(0,0,0,0.45)', border: '1px solid rgba(255,255,255,0.06)' }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 16, fontWeight: 800, color: '#34d399' }}>{stats.completed}/{stats.total}</div>
            <div style={{ fontSize: 10, color: 'var(--text-dim)' }}>Cleared</div>
          </div>
          <div style={{ padding: 8, borderRadius: 8, background: 'rgba(0,0,0,0.45)', border: '1px solid rgba(255,255,255,0.06)' }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 16, fontWeight: 800, color: '#fbbf24' }}>{stats.bestStreak}d</div>
            <div style={{ fontSize: 10, color: 'var(--text-dim)' }}>Best Streak</div>
          </div>
          <div style={{ padding: 8, borderRadius: 8, background: 'rgba(0,0,0,0.45)', border: '1px solid rgba(255,255,255,0.06)' }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 16, fontWeight: 800, color: '#00f2ff' }}>{stats.integratedCount}</div>
            <div style={{ fontSize: 10, color: 'var(--text-dim)' }}>Linked</div>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6 }}>
          {(['Body', 'Mind', 'Work', 'Custom'] as const).map((cat) => {
            const c = stats.byCategory[cat];
            return (
              <div key={cat} style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-dim)', textAlign: 'center' }}>
                {cat}: <strong style={{ color: '#fff' }}>{c.completed}/{c.total}</strong>
              </div>
            );
          })}
        </div>
      </div>

      {/* Monthly Calendar Grid */}
      <div className="cyber-panel" style={{ padding: 14, borderRadius: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
          <button type="button" onClick={() => shiftMonth(-1)} className="quest-touch-btn" style={{ minWidth: 40, minHeight: 40 }} aria-label="Previous month">
            <ChevronLeft size={16} />
          </button>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 13, fontWeight: 700, color: '#fff', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <Calendar size={14} style={{ color: 'var(--cyan-primary)' }} /> {monthLabel}
          </span>
          <button type="button" onClick={() => shiftMonth(1)} className="quest-touch-btn" style={{ minWidth: 40, minHeight: 40 }} aria-label="Next month">
            <ChevronRight size={16} />
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 4, textAlign: 'center', fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-muted)', marginBottom: 6 }}>
          {WEEKDAYS.map((w) => (
            <div key={w}>{w}</div>
          ))}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 4 }}>
          {calendarCells.map((cell, idx) => {
            if (!cell) return <div key={`empty-${idx}`} />;
            const isSelected = cell.dateStr === selectedDate;
            const isToday = cell.dateStr === todayStr;
            const scheduledCount = quests.filter((q) => q.scheduledDate === cell.dateStr || q.lastCompletedDate === cell.dateStr).length;

            return (
              <button
                key={cell.dateStr}
                type="button"
                onClick={() => setSelectedDate(cell.dateStr)}
                style={{
                  minHeight: 40,
                  borderRadius: 8,
                  border: isSelected
                    ? '1px solid var(--cyan-primary)'
                    : isToday
                      ? '1px solid rgba(251, 191, 36, 0.45)'
                      : '1px solid rgba(255,255,255,0.06)',
                  background: isSelected ? 'rgba(0, 242, 255, 0.16)' : 'rgba(0,0,0,0.45)',
                  color: isSelected ? '#00f2ff' : '#e2e8f0',
                  fontFamily: 'var(--font-mono)',
                  fontSize: 12,
                  fontWeight: isSelected || isToday ? 700 : 500,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                }}
              >
                <span>{cell.day}</span>
                {scheduledCount > 0 && (
                  <span style={{ width: 5, height: 5, borderRadius: '50%', background: '#34d399', marginTop: 2 }} />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Date Agenda */}
      <div className="cyber-panel" style={{ padding: 14, borderRadius: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, fontWeight: 700, color: '#fff' }}>
            Agenda · {selectedDate}
          </span>
          <button
            type="button"
            onClick={() => onScheduleDate(selectedDate)}
            className="btn-cyber-primary"
            style={{ minHeight: 36, padding: '4px 10px', fontSize: 11, display: 'inline-flex', alignItems: 'center', gap: 4 }}
          >
            <Plus size={13} /> Schedule
          </button>
        </div>

        {dayQuests.length === 0 ? (
          <div style={{ fontSize: 12, color: 'var(--text-dim)', padding: '8px 0' }}>
            No scheduled tasks for this date. Tap Schedule to plan one.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {dayQuests.map((q) => (
              <div key={q.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 10px', borderRadius: 8, background: 'rgba(0,0,0,0.45)', border: '1px solid rgba(255,255,255,0.06)' }}>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 600, color: q.completed ? 'var(--text-muted)' : '#fff', textDecoration: q.completed ? 'line-through' : 'none' }}>
                    {q.title}
                  </div>
                  <div style={{ fontSize: 10, color: 'var(--text-dim)', fontFamily: 'var(--font-mono)' }}>
                    {q.category}{q.reminderTime ? ` · Reminder ${q.reminderTime}` : ''}
                  </div>
                </div>
                {!q.completed && (
                  <button
                    type="button"
                    onClick={() => onCompleteQuest(q)}
                    style={{ minHeight: 36, padding: '0 10px', borderRadius: 8, border: '1px solid var(--cyan-primary)', background: 'rgba(0,242,255,0.12)', color: 'var(--cyan-primary)', fontSize: 11, fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 4, cursor: 'pointer' }}
                  >
                    <CheckCircle2 size={13} /> Done
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
