'use client';

import React, { useState, useEffect } from 'react';
import BottomSheet from '@/shared/ui/BottomSheet';
import { Drill } from '../domain/types';
import { Play, Pause, RotateCcw, CheckCircle2 } from 'lucide-react';

interface GuidedDrillModalProps {
  drill: Drill | null;
  onClose: () => void;
  onComplete: (roundsCompleted: number, repsCompleted: number, durationSeconds: number) => void;
}

export const GuidedDrillModal: React.FC<GuidedDrillModalProps> = ({
  drill,
  onClose,
  onComplete,
}) => {
  const [currentRound, setCurrentRound] = useState(1);
  const [secondsLeft, setSecondsLeft] = useState(drill ? (drill.targetCount > 50 ? drill.targetCount : 60) : 60);
  const [isActive, setIsActive] = useState(false);
  const [totalSeconds, setTotalSeconds] = useState(0);

  useEffect(() => {
    if (!drill) return;
    const initialDuration = drill.targetCount > 50 ? drill.targetCount : 60;
    setSecondsLeft(initialDuration);
    setCurrentRound(1);
    setIsActive(false);
    setTotalSeconds(0);
  }, [drill]);

  useEffect(() => {
    let timer: NodeJS.Timeout | null = null;
    if (isActive && secondsLeft > 0) {
      timer = setInterval(() => {
        setSecondsLeft((s) => s - 1);
        setTotalSeconds((t) => t + 1);
      }, 1000);
    } else if (secondsLeft === 0 && isActive) {
      setIsActive(false);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [isActive, secondsLeft]);

  if (!drill) return null;

  const handleNextRound = () => {
    if (currentRound < drill.rounds) {
      setCurrentRound((r) => r + 1);
      const initialDuration = drill.targetCount > 50 ? drill.targetCount : 60;
      setSecondsLeft(initialDuration);
      setIsActive(false);
    } else {
      // Completed all rounds
      onComplete(drill.rounds, drill.targetCount * drill.rounds, Math.max(1, totalSeconds));
      onClose();
    }
  };

  const handleFinishEarly = () => {
    onComplete(currentRound, drill.targetCount * currentRound, Math.max(1, totalSeconds));
    onClose();
  };

  return (
    <BottomSheet isOpen={Boolean(drill)} onClose={onClose} title={drill.name.toUpperCase()}>
      <div className="space-y-4 text-slate-200">
        <p className="text-xs text-slate-400 leading-relaxed">
          {drill.description}
        </p>

        {/* Round & Timer Display */}
        <div className="flex flex-col items-center justify-center p-6 bg-void-darker/80 border border-slate-700/60 rounded-2xl text-center">
          <div className="text-xs uppercase font-mono tracking-widest text-cyan-400 font-bold mb-1">
            Round {currentRound} of {drill.rounds}
          </div>
          <div className="text-5xl font-black font-mono tracking-tight text-slate-100 my-2">
            {Math.floor(secondsLeft / 60)}:{(secondsLeft % 60).toString().padStart(2, '0')}
          </div>
          <div className="text-[11px] text-slate-400">
            Target: {drill.targetCount} {drill.targetCount > 50 ? 'seconds' : 'repetitions'}
          </div>
        </div>

        {/* Controls */}
        <div className="flex gap-2">
          <button
            onClick={() => setIsActive((a) => !a)}
            className="flex-1 flex items-center justify-center gap-2 min-h-[46px] rounded-xl bg-slate-800 hover:bg-slate-700 font-semibold text-slate-100 border border-slate-600 transition-colors"
          >
            {isActive ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
            {isActive ? 'Pause Cadence' : 'Start Timer'}
          </button>
          <button
            onClick={() => {
              setIsActive(false);
              setSecondsLeft(drill.targetCount > 50 ? drill.targetCount : 60);
            }}
            className="px-4 min-h-[46px] rounded-xl bg-slate-900 border border-slate-700 text-slate-400 hover:text-slate-200 transition-colors"
            title="Reset Round"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>

        {/* Complete Round Action */}
        <div className="pt-2 flex flex-col gap-2">
          <button
            onClick={handleNextRound}
            className="flex items-center justify-center gap-2 w-full min-h-[48px] px-4 py-3 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-bold rounded-xl shadow-lg shadow-cyan-500/25 transition-all text-xs uppercase tracking-wider"
          >
            <CheckCircle2 className="w-4 h-4" />
            {currentRound < drill.rounds ? `Log Round ${currentRound} & Advance` : 'Complete All Rounds (Log Session)'}
          </button>

          {currentRound > 1 && currentRound <= drill.rounds && (
            <button
              onClick={handleFinishEarly}
              className="w-full text-center text-xs text-slate-400 hover:text-slate-200 py-1"
            >
              Finish Early ({currentRound - 1} rounds completed)
            </button>
          )}
        </div>
      </div>
    </BottomSheet>
  );
};
