'use client';

import React, { useState, useMemo } from 'react';
import { useStore } from '@/store/useStore';
import { toLocalDateString, dailySummary, weeklySummary, monthlySummary } from '../domain/history';
import CalendarHeatmap from './CalendarHeatmap';
import SimpleBarChart, { BarChartItem } from './SimpleBarChart';
import TrainingProfileModal from './TrainingProfileModal';
import MetricCard from './MetricCard';
import { ChevronLeft, ChevronRight, Settings } from 'lucide-react';

export default function TrainingInsightsView() {
  const { sessions } = useStore();
  const [tab, setTab] = useState<'day' | 'week' | 'month'>('week');
  const [selectedDate, setSelectedDate] = useState(() => toLocalDateString(new Date()));
  const [currentYear, setCurrentYear] = useState(() => new Date().getFullYear());
  const [currentMonth, setCurrentMonth] = useState(() => new Date().getMonth() + 1);
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  const shiftDay = (days: number) => {
    const parts = selectedDate.split('-').map(Number);
    const d = new Date(parts[0], parts[1] - 1, parts[2] + days);
    setSelectedDate(toLocalDateString(d));
  };

  const weekStart = useMemo(() => {
    const parts = selectedDate.split('-').map(Number);
    const d = new Date(parts[0], parts[1] - 1, parts[2]);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    d.setDate(diff);
    return toLocalDateString(d);
  }, [selectedDate]);

  const dayData = useMemo(() => dailySummary(selectedDate, sessions), [selectedDate, sessions]);
  const daySessions = useMemo(
    () => sessions.filter((s) => toLocalDateString(s.date) === selectedDate),
    [sessions, selectedDate]
  );
  const weekData = useMemo(() => weeklySummary(weekStart, sessions), [weekStart, sessions]);
  const monthData = useMemo(
    () => monthlySummary(currentYear, currentMonth, sessions),
    [currentYear, currentMonth, sessions]
  );

  const weekChartData: BarChartItem[] = useMemo(() => {
    return [0, 1, 2, 3, 4, 5, 6].map((offset) => {
      const parts = weekStart.split('-').map(Number);
      const d = new Date(parts[0], parts[1] - 1, parts[2] + offset);
      const s = dailySummary(toLocalDateString(d), sessions);
      const vol = Math.round(s.totalVolumeKg);
      return {
        label: ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'][offset],
        value: vol,
        displayValue: `${vol}kg`,
      };
    });
  }, [weekStart, sessions]);

  const muscleChartData: BarChartItem[] = useMemo(() => {
    return Object.entries(monthData.muscleGroupSets).map(([muscle, sets]) => ({
      label: muscle.slice(0, 4),
      value: sets,
      displayValue: `${sets}s`,
    }));
  }, [monthData.muscleGroupSets]);

  return (
    <div className="space-y-4 pb-12">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold font-mono tracking-wider text-white">TRAINING INTEL</h1>
          <p className="text-xs font-mono text-gray-400">RADAR & PERFORMANCE LOG // ARISE</p>
        </div>
        <button
          type="button"
          onClick={() => setIsProfileOpen(true)}
          className="p-2 rounded bg-white/5 border border-white/10 hover:border-[var(--cyan-primary,#00f2ff)] text-gray-300 hover:text-white"
          style={{ minWidth: 44, minHeight: 44 }}
          aria-label="Training Profile Settings"
        >
          <Settings size={18} />
        </button>
      </div>

      <div className="flex rounded bg-black/40 border border-white/10 p-1 font-mono text-xs">
        {(['day', 'week', 'month'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`flex-1 py-2 text-center rounded transition-all ${
              tab === t
                ? 'bg-[var(--cyan-primary,#00f2ff)] text-black font-bold shadow-[0_0_10px_rgba(0,242,255,0.4)]'
                : 'text-gray-400 hover:text-white'
            }`}
            style={{ minHeight: 40 }}
          >
            {t.toUpperCase()}
          </button>
        ))}
      </div>

      {tab === 'day' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between p-2 rounded bg-white/5 border border-white/10">
            <button type="button" onClick={() => shiftDay(-1)} className="p-2 text-gray-400 hover:text-white" style={{ minWidth: 44, minHeight: 44 }} aria-label="Previous day">
              <ChevronLeft size={18} />
            </button>
            <span className="font-mono text-sm font-bold text-white">{selectedDate}</span>
            <button type="button" onClick={() => shiftDay(1)} className="p-2 text-gray-400 hover:text-white" style={{ minWidth: 44, minHeight: 44 }} aria-label="Next day">
              <ChevronRight size={18} />
            </button>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <MetricCard label="SESSIONS" value={dayData.sessionsCount} />
            <MetricCard label="SETS" value={dayData.totalSets} />
            <MetricCard label="REPS" value={dayData.totalReps} />
            <MetricCard label="VOLUME" value={`${Math.round(dayData.totalVolumeKg)}kg`} />
            <MetricCard label="TIME" value={`${Math.round(dayData.totalDurationSeconds / 60)}m`} />
            <MetricCard label="XP" value={`+${dayData.totalXp}`} highlight />
          </div>
          <div className="cyber-panel p-3">
            <div className="text-xs font-mono text-gray-400 mb-2 font-bold">LOGGED RAIDS ({daySessions.length}):</div>
            {daySessions.length === 0 ? (
              <p className="text-xs font-mono text-gray-500 py-4 text-center">No gate encounters recorded on this date.</p>
            ) : (
              <div className="space-y-2">
                {daySessions.map((s, idx) => (
                  <div key={idx} className="p-2.5 rounded bg-black/40 border border-white/5 text-xs flex justify-between">
                    <div>
                      <div className="font-bold text-white">{s.programDayName || 'Training Session'}</div>
                      <div className="text-[11px] font-mono text-gray-400">{s.sets.length} sets • {Math.round(s.durationSeconds / 60)}m</div>
                    </div>
                    <span className="text-[var(--cyan-primary,#00f2ff)] font-mono font-bold">+{s.totalXp} XP</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'week' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between p-2 rounded bg-white/5 border border-white/10">
            <button type="button" onClick={() => shiftDay(-7)} className="p-2 text-gray-400 hover:text-white" style={{ minWidth: 44, minHeight: 44 }} aria-label="Previous week">
              <ChevronLeft size={18} />
            </button>
            <span className="font-mono text-xs font-bold text-white">WEEK OF {weekStart}</span>
            <button type="button" onClick={() => shiftDay(7)} className="p-2 text-gray-400 hover:text-white" style={{ minWidth: 44, minHeight: 44 }} aria-label="Next week">
              <ChevronRight size={18} />
            </button>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <MetricCard label="ACTIVE" value={`${weekData.activeDaysCount}/7`} />
            <MetricCard label="SETS" value={weekData.totalSets} />
            <MetricCard label="VOLUME" value={`${Math.round(weekData.totalVolumeKg)}kg`} />
            <MetricCard label="TIME" value={`${Math.round(weekData.totalDurationSeconds / 60)}m`} />
            <MetricCard label="PRS" value={weekData.prsHit.length} />
            <MetricCard label="XP" value={`+${weekData.totalXp}`} highlight />
          </div>
          <div className="cyber-panel p-3">
            <div className="text-xs font-mono text-gray-400 mb-3 font-bold">DAILY VOLUME (KG)</div>
            <SimpleBarChart items={weekChartData} maxHeight={120} />
          </div>
        </div>
      )}

      {tab === 'month' && (
        <div className="space-y-4">
          <CalendarHeatmap
            year={currentYear}
            month={currentMonth}
            activeDays={monthData.activeDays}
            selectedDate={selectedDate}
            onSelectDate={(d) => { setSelectedDate(d); setTab('day'); }}
            onMonthChange={(y, m) => { setCurrentYear(y); setCurrentMonth(m); }}
          />
          <div className="grid grid-cols-3 gap-2">
            <MetricCard label="RAIDS" value={monthData.sessionsCount} />
            <MetricCard label="ACTIVE" value={`${monthData.activeDays.length}d`} />
            <MetricCard label="VOLUME" value={`${Math.round(monthData.totalVolumeKg)}kg`} />
            <MetricCard label="SETS" value={monthData.totalSets} />
            <MetricCard label="PRS" value={monthData.prsHit.length} />
            <MetricCard label="XP" value={`+${monthData.totalXp}`} highlight />
          </div>
          {muscleChartData.length > 0 && (
            <div className="cyber-panel p-3">
              <div className="text-xs font-mono text-gray-400 mb-3 font-bold">SETS BY MUSCLE GROUP</div>
              <SimpleBarChart items={muscleChartData} maxHeight={120} />
            </div>
          )}
        </div>
      )}

      <TrainingProfileModal isOpen={isProfileOpen} onClose={() => setIsProfileOpen(false)} />
    </div>
  );
}
