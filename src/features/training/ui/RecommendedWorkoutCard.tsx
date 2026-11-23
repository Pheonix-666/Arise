'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useStore } from '@/store/useStore';
import { EXERCISES, EXERCISE_BY_ID } from '@/data/exercises';
import { recommendNextWorkout } from '../domain/recommender';
import { toLocalDateString } from '../domain/history';
import { ProgramExercise } from '@/types';
import ExerciseSwapModal from './ExerciseSwapModal';
import { Sparkles, Play, ArrowRightLeft, ShieldAlert } from 'lucide-react';

export default function RecommendedWorkoutCard() {
  const router = useRouter();
  const { trainingProfile, sessions, startWorkout } = useStore();

  const todayStr = useMemo(() => toLocalDateString(new Date()), []);
  const baseRecommendation = useMemo(() => {
    return recommendNextWorkout(trainingProfile, sessions, EXERCISES, todayStr);
  }, [trainingProfile, sessions, todayStr]);

  // Local overrides when user swaps an exercise
  const [swaps, setSwaps] = useState<Record<string, string>>({});
  const [swapTarget, setSwapTarget] = useState<{
    id: string;
    muscle: string;
  } | null>(null);

  const activeExercises = useMemo(() => {
    return baseRecommendation.exercises.map((item) => {
      const actualId = swaps[item.exerciseId] || item.exerciseId;
      const ex = EXERCISE_BY_ID[actualId];
      return {
        ...item,
        exerciseId: actualId,
        name: ex?.name || actualId,
        muscleGroup: ex?.muscleGroup || 'Full Body',
      };
    });
  }, [baseRecommendation.exercises, swaps]);

  const handleSwap = (oldId: string, newId: string) => {
    setSwaps((prev) => ({ ...prev, [oldId]: newId }));
  };

  const handleStart = () => {
    const planned: ProgramExercise[] = activeExercises.map((e) => ({
      exerciseId: e.exerciseId,
      sets: e.sets,
      reps: String(e.reps),
    }));
    startWorkout(undefined, baseRecommendation.title, planned);
    router.push('/missions/raid');
  };

  return (
    <div className="cyber-panel cyber-panel-corner gate-box" style={{ marginBottom: '16px' }}>
      {/* Header */}
      <div className="gate-box-header">
        <span
          className="flex items-center gap-1.5 font-mono text-xs font-bold"
          style={{ color: 'var(--cyan-primary, #00f2ff)' }}
        >
          <Sparkles size={16} /> [ SYSTEM RECOMMENDED RAID ]
        </span>
        <span className="threat-tag">
          {baseRecommendation.estimatedMinutes} MIN
        </span>
      </div>

      {/* Title & Rationale */}
      <h2 className="gate-title">{baseRecommendation.title}</h2>
      <p className="text-xs font-mono text-gray-300 mt-1 mb-3">
        {baseRecommendation.rationale}
      </p>

      {/* Encounters list */}
      <div className="raids-preview-box">
        <div className="text-xs font-mono text-gray-400 font-bold mb-2">
          RECOMMENDED ENCOUNTERS ({activeExercises.length}):
        </div>
        <div className="space-y-2">
          {activeExercises.map((item, idx) => (
            <div
              key={`${item.exerciseId}-${idx}`}
              className="flex items-center justify-between p-2 rounded bg-black/40 border border-white/5 text-xs"
            >
              <div className="flex-1 mr-2">
                <div className="font-bold text-white flex items-center gap-1.5">
                  <span>{item.name}</span>
                  {item.suggestedWeight !== undefined && item.suggestedWeight > 0 && (
                    <span className="text-[var(--cyan-primary,#00f2ff)] font-mono text-[11px]">
                      @{item.suggestedWeight}kg
                    </span>
                  )}
                </div>
                <div className="text-[11px] font-mono text-gray-400 mt-0.5">
                  {item.reason}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="font-mono font-bold text-[var(--cyan-primary,#00f2ff)] text-xs">
                  {item.sets} × {item.reps}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setSwapTarget({ id: item.exerciseId, muscle: item.muscleGroup })
                  }
                  className="p-1.5 rounded hover:bg-white/10 text-gray-400 hover:text-white transition-colors"
                  aria-label={`Swap ${item.name}`}
                  style={{ minWidth: 32, minHeight: 32 }}
                >
                  <ArrowRightLeft size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Footer & Disclaimer */}
      <div className="gate-footer flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="flex items-center gap-1.5 text-[10px] font-mono text-gray-400">
          <ShieldAlert size={12} className="shrink-0 text-amber-400" />
          <span>Algorithmic recommendation based on past activity. Not medical advice.</span>
        </div>

        <button
          type="button"
          onClick={handleStart}
          className="btn-cyber-primary flex items-center justify-center gap-2"
          style={{ minHeight: 44 }}
        >
          <Play size={16} />
          <span>START PROTOCOL</span>
        </button>
      </div>

      {/* Swap Modal */}
      {swapTarget && (
        <ExerciseSwapModal
          isOpen={Boolean(swapTarget)}
          onClose={() => setSwapTarget(null)}
          currentExerciseId={swapTarget.id}
          targetMuscle={swapTarget.muscle}
          profileEquipment={trainingProfile.equipment}
          onSwap={handleSwap}
        />
      )}
    </div>
  );
}
