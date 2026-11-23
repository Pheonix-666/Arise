'use client';

import React from 'react';
import { SupportedExercise } from '../domain/types';
import { CheckCircle2, AlertCircle, Smartphone, Play } from 'lucide-react';

interface SetupGuidanceProps {
  exercise: SupportedExercise;
  isReady: boolean;
  onStart: () => void;
}

const GUIDANCE: Record<SupportedExercise, { title: string; steps: string[] }> = {
  push_up: {
    title: 'Push-Up Setup',
    steps: [
      'Prop phone on floor or low stand ~6–8 ft away.',
      'Face camera side-on (lateral profile).',
      'Ensure head, hips, and feet remain in frame.',
    ],
  },
  squat: {
    title: 'Squat Setup',
    steps: [
      'Place phone at knee or waist height ~6–10 ft away.',
      'Stand at side profile or 45° angle.',
      'Keep full body from head to feet visible throughout.',
    ],
  },
  sit_up: {
    title: 'Sit-Up Setup',
    steps: [
      'Prop phone on floor ~6–8 ft away.',
      'Lie down in full lateral profile.',
      'Ensure shoulders, hips, and knees are in view.',
    ],
  },
};

export const SetupGuidance: React.FC<SetupGuidanceProps> = ({
  exercise,
  isReady,
  onStart,
}) => {
  const guide = GUIDANCE[exercise];

  return (
    <div className="absolute inset-0 z-30 flex flex-col justify-between p-5 bg-black/85 backdrop-blur-md">
      <div className="mt-4 text-center">
        <div className="inline-flex items-center gap-2 px-3 py-1 mb-2 text-xs font-semibold uppercase tracking-widest text-cyan-400 bg-cyan-950/60 border border-cyan-500/40 rounded-full">
          <Smartphone className="w-3.5 h-3.5" />
          Optical Tracking Calibration
        </div>
        <h2 className="text-2xl font-black tracking-wide text-slate-100 uppercase">
          {guide.title}
        </h2>
      </div>

      <div className="bg-slate-900/80 border border-slate-700/60 rounded-2xl p-4 max-w-sm mx-auto w-full space-y-3">
        <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          Positioning Checklist
        </div>
        <ul className="space-y-2 text-sm text-slate-200">
          {guide.steps.map((step, i) => (
            <li key={i} className="flex items-start gap-2.5">
              <span className="flex-shrink-0 w-5 h-5 rounded-full bg-cyan-950 text-cyan-400 text-xs font-bold flex items-center justify-center border border-cyan-500/40 mt-0.5">
                {i + 1}
              </span>
              <span>{step}</span>
            </li>
          ))}
        </ul>

        <div className="pt-2 border-t border-slate-800">
          <div
            className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium ${
              isReady
                ? 'bg-emerald-950/60 text-emerald-300 border border-emerald-500/30'
                : 'bg-amber-950/60 text-amber-300 border border-amber-500/30'
            }`}
          >
            {isReady ? (
              <>
                <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                <span>Hunter locked in frame. Ready to engage.</span>
              </>
            ) : (
              <>
                <AlertCircle className="w-4 h-4 text-amber-400 flex-shrink-0" />
                <span>Step back until your body appears in the frame.</span>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-sm mx-auto w-full pb-4">
        <button
          onClick={onStart}
          className="flex items-center justify-center gap-2 w-full min-h-[52px] px-6 py-3.5 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-bold rounded-xl shadow-lg shadow-cyan-500/25 transition-all text-base uppercase tracking-wider"
        >
          <Play className="w-5 h-5 fill-current" />
          Start Tracking
        </button>
      </div>
    </div>
  );
};
