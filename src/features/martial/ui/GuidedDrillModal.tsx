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
      <div className="ma-guided-box">
        <p className="ma-drill-desc">{drill.description}</p>

        <div className="ma-timer-card">
          <div className="ma-timer-round">
            Round {currentRound} of {drill.rounds}
          </div>
          <div className="ma-timer-clock">
            {Math.floor(secondsLeft / 60)}:{(secondsLeft % 60).toString().padStart(2, '0')}
          </div>
          <div className="ma-drill-target">
            Target: {drill.targetCount} {drill.targetCount > 50 ? 'seconds' : 'repetitions'}
          </div>
        </div>

        <div className="ma-guided-controls">
          <button
            type="button"
            onClick={() => setIsActive((a) => !a)}
            className="ma-guided-btn-sec"
            style={{ flex: 1 }}
          >
            {isActive ? <Pause size={16} /> : <Play size={16} fill="currentColor" />}
            <span>{isActive ? 'Pause' : 'Start Timer'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setIsActive(false);
              setSecondsLeft(drill.targetCount > 50 ? drill.targetCount : 60);
            }}
            className="ma-guided-btn-sec"
            title="Reset Round"
            aria-label="Reset round timer"
          >
            <RotateCcw size={16} />
          </button>
        </div>

        <button
          type="button"
          onClick={handleNextRound}
          className="ma-engage-btn"
          style={{ width: '100%', minHeight: 48, justifyContent: 'center' }}
        >
          <CheckCircle2 size={16} />
          <span>
            {currentRound < drill.rounds
              ? `Log Round ${currentRound} & Next`
              : 'Complete All Rounds (Log Session)'}
          </span>
        </button>

        {currentRound > 1 && currentRound <= drill.rounds && (
          <button
            type="button"
            onClick={handleFinishEarly}
            className="ma-guided-btn-sec"
            style={{ width: '100%' }}
          >
            Finish Early ({currentRound - 1} rounds)
          </button>
        )}
      </div>
    </BottomSheet>
  );
};
