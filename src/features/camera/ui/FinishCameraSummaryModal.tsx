'use client';

import React, { useState } from 'react';
import BottomSheet from '@/shared/ui/BottomSheet';
import { CameraSessionSummary, FormFlag } from '../domain/types';
import { Check, Plus, Minus, AlertTriangle, ShieldCheck } from 'lucide-react';

interface FinishCameraSummaryModalProps {
  isOpen: boolean;
  onClose: () => void;
  summary: CameraSessionSummary;
  onSave: (finalReps: number, avgConfidence: number, formFlags: string[]) => void;
  exerciseName?: string;
}

const FORM_FLAG_LABELS: Record<FormFlag, string> = {
  likely_hip_sag: 'Likely hip sag (brace core & glutes)',
  likely_hip_pike: 'Likely hip pike (keep torso in straight line)',
  likely_insufficient_depth: 'Likely incomplete depth (reach full bottom range)',
  likely_knee_cave: 'Likely knee valgus (drive knees outward)',
  likely_incomplete_range: 'Likely partial extension (reach top lockout)',
};

export const FinishCameraSummaryModal: React.FC<FinishCameraSummaryModalProps> = ({
  isOpen,
  onClose,
  summary,
  onSave,
  exerciseName = 'Exercise',
}) => {
  const [reps, setReps] = useState<number>(summary.countedReps);

  const activeFlags = (Object.keys(summary.flagsHistogram) as FormFlag[]).filter(
    (f) => summary.flagsHistogram[f] > 0
  );

  const confidencePct = Math.round(summary.avgConfidence * 100);

  const handleSave = () => {
    onSave(reps, summary.avgConfidence, activeFlags);
    onClose();
  };

  return (
    <BottomSheet isOpen={isOpen} onClose={onClose} title="OPTICAL SCAN COMPLETE">
      <div className="space-y-5 text-slate-200">
        <div className="text-center pt-1">
          <div className="text-xs uppercase tracking-widest text-cyan-400 font-semibold mb-1">
            {exerciseName}
          </div>
          <p className="text-xs text-slate-400 italic">
            Rep counts are estimated by on-device computer vision.
          </p>
        </div>

        {/* Rep Adjustment Control */}
        <div className="flex items-center justify-center gap-6 p-4 bg-void-darker/80 border border-slate-700/60 rounded-2xl">
          <button
            onClick={() => setReps((r) => Math.max(0, r - 1))}
            className="w-12 h-12 flex items-center justify-center rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600 transition-colors"
            aria-label="Decrease reps"
          >
            <Minus className="w-5 h-5" />
          </button>

          <div className="text-center min-w-[80px]">
            <div className="text-4xl font-black text-cyan-400 tracking-tight">
              {reps}
            </div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mt-1">
              Estimated Reps
            </div>
          </div>

          <button
            onClick={() => setReps((r) => r + 1)}
            className="w-12 h-12 flex items-center justify-center rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600 transition-colors"
            aria-label="Increase reps"
          >
            <Plus className="w-5 h-5" />
          </button>
        </div>

        {/* Metrics Grid */}
        <div className="grid grid-cols-3 gap-2.5 text-center">
          <div className="p-3 bg-slate-900/60 border border-slate-800 rounded-xl">
            <div className="text-lg font-bold text-slate-100">{summary.partialReps}</div>
            <div className="text-[10px] uppercase tracking-wider text-slate-400 mt-0.5">
              Partials
            </div>
          </div>
          <div className="p-3 bg-slate-900/60 border border-slate-800 rounded-xl">
            <div className="text-lg font-bold text-slate-100">{confidencePct}%</div>
            <div className="text-[10px] uppercase tracking-wider text-slate-400 mt-0.5">
              Quality
            </div>
          </div>
          <div className="p-3 bg-slate-900/60 border border-slate-800 rounded-xl">
            <div className="text-lg font-bold text-slate-100">{summary.durationSeconds}s</div>
            <div className="text-[10px] uppercase tracking-wider text-slate-400 mt-0.5">
              Time
            </div>
          </div>
        </div>

        {/* Form Observations */}
        {activeFlags.length > 0 && (
          <div className="p-3.5 bg-amber-950/30 border border-amber-500/30 rounded-xl space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-300 uppercase tracking-wider">
              <AlertTriangle className="w-4 h-4 text-amber-400" />
              Form Observations
            </div>
            <ul className="text-xs text-amber-200/90 space-y-1 pl-5 list-disc">
              {activeFlags.map((flag) => (
                <li key={flag}>{FORM_FLAG_LABELS[flag] ?? flag}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex flex-col gap-2.5 pt-2 pb-1">
          <button
            onClick={handleSave}
            className="flex items-center justify-center gap-2 w-full min-h-[48px] px-4 py-3 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-bold rounded-xl shadow-lg shadow-cyan-500/25 transition-all text-sm uppercase tracking-wider"
          >
            <ShieldCheck className="w-4 h-4" />
            Log Set (Camera Verified 1.0x XP)
          </button>
          <button
            onClick={onClose}
            className="flex items-center justify-center w-full min-h-[44px] px-4 py-2.5 text-slate-400 hover:text-slate-200 font-medium text-xs tracking-wider uppercase transition-colors"
          >
            Discard
          </button>
        </div>
      </div>
    </BottomSheet>
  );
};
