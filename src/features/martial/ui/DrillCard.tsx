'use client';

import React from 'react';
import { Drill } from '../domain/types';
import { Camera, Timer, Lock, Play } from 'lucide-react';

interface DrillCardProps {
  drill: Drill;
  userLevel: number;
  onEngage: (drill: Drill) => void;
}

export const DrillCard: React.FC<DrillCardProps> = ({ drill, userLevel, onEngage }) => {
  const isLocked = userLevel < drill.level;

  return (
    <div
      className={`p-4 rounded-xl border transition-all ${
        isLocked
          ? 'bg-slate-950/40 border-slate-900 opacity-60'
          : 'bg-slate-900/70 border-slate-800/80 hover:border-slate-700'
      }`}
    >
      <div className="flex items-start justify-between gap-2 mb-2">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-cyan-400 bg-cyan-950/60 border border-cyan-500/30 px-1.5 py-0.5 rounded">
              L{drill.level}
            </span>
            {drill.type === 'camera' ? (
              <span className="inline-flex items-center gap-1 text-[10px] font-mono text-emerald-400 bg-emerald-950/40 border border-emerald-500/30 px-1.5 py-0.5 rounded">
                <Camera className="w-2.5 h-2.5" />
                Optical (1.0x XP)
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-[10px] font-mono text-slate-400 bg-slate-800/60 border border-slate-700/40 px-1.5 py-0.5 rounded">
                <Timer className="w-2.5 h-2.5" />
                Guided (0.6x XP)
              </span>
            )}
          </div>
          <h4 className="text-sm font-bold text-slate-100">{drill.name}</h4>
        </div>

        <div className="text-right font-mono text-xs text-amber-300 font-semibold">
          +{drill.baseXp} XP
        </div>
      </div>

      <p className="text-xs text-slate-400 mb-3 leading-relaxed">
        {drill.description}
      </p>

      <div className="flex items-center justify-between pt-2 border-t border-slate-800/60">
        <div className="text-[11px] font-mono text-slate-400">
          Target: <span className="text-slate-200 font-bold">{drill.targetCount} {drill.type === 'guided' && drill.targetCount > 50 ? 'sec' : 'reps'} × {drill.rounds} rnds</span>
        </div>

        {isLocked ? (
          <button
            disabled
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-800/50 text-slate-400 border border-slate-800 cursor-not-allowed"
          >
            <Lock className="w-3 h-3" />
            Unlocks at L{drill.level}
          </button>
        ) : (
          <button
            onClick={() => onEngage(drill)}
            className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 uppercase tracking-wider transition-colors shadow-sm shadow-cyan-500/20"
          >
            <Play className="w-3 h-3 fill-current" />
            Engage
          </button>
        )}
      </div>
    </div>
  );
};
