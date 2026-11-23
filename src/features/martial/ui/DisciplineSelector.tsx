'use client';

import React from 'react';
import { DisciplineId } from '../domain/types';
import { DISCIPLINES } from '../domain/catalog';

interface DisciplineSelectorProps {
  selected: DisciplineId;
  onSelect: (id: DisciplineId) => void;
  levels: Record<DisciplineId, number>;
  sessionCounts: Record<DisciplineId, number>;
}

export const DisciplineSelector: React.FC<DisciplineSelectorProps> = ({
  selected,
  onSelect,
  levels,
  sessionCounts,
}) => {
  const ids: DisciplineId[] = ['boxing', 'karate', 'jujutsu', 'taekwondo'];

  return (
    <div className="grid grid-cols-2 gap-2 mb-4">
      {ids.map((id) => {
        const disc = DISCIPLINES[id];
        const isSelected = selected === id;
        const level = levels[id] || 1;
        const sessions = sessionCounts[id] || 0;
        const progressInLevel = (sessions % 3) / 3;

        return (
          <button
            key={id}
            onClick={() => onSelect(id)}
            className={`p-3 text-left rounded-xl border transition-all ${
              isSelected
                ? 'bg-slate-900 border-cyan-400/80 shadow-md shadow-cyan-950/30 ring-1 ring-cyan-500/50'
                : 'bg-void-darker/60 border-slate-800 hover:border-slate-700'
            }`}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="font-bold text-sm tracking-wide text-slate-100">
                {disc.name}
              </span>
              <span className="text-[10px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-cyan-950 text-cyan-300 border border-cyan-500/30">
                L{level}
              </span>
            </div>
            <div className="text-[11px] text-slate-400 mb-2 truncate">
              {disc.tagline}
            </div>

            {/* Level progress bar */}
            <div className="w-full h-1 bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-cyan-400 transition-all duration-300"
                style={{ width: `${Math.round(progressInLevel * 100)}%` }}
              />
            </div>
            <div className="text-[9px] text-slate-400 mt-1 font-mono">
              {sessions % 3}/3 sessions to L{Math.min(5, level + 1)}
            </div>
          </button>
        );
      })}
    </div>
  );
};
