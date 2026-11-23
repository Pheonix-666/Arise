'use client';

import React from 'react';
import BottomSheet from '@/shared/ui/BottomSheet';
import { EXERCISES, EXERCISE_BY_ID } from '@/data/exercises';
import { EquipmentAccess } from '../domain/types';
import { Dumbbell, ArrowRightLeft } from 'lucide-react';

export interface ExerciseSwapModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentExerciseId: string;
  targetMuscle: string;
  profileEquipment: EquipmentAccess;
  onSwap: (oldExerciseId: string, newExerciseId: string) => void;
}

export default function ExerciseSwapModal({
  isOpen,
  onClose,
  currentExerciseId,
  targetMuscle,
  profileEquipment,
  onSwap,
}: ExerciseSwapModalProps) {
  const currentEx = EXERCISE_BY_ID[currentExerciseId];

  const availableAlternatives = EXERCISES.filter((ex) => {
    if (ex.id === currentExerciseId) return false;

    // Muscle group matching (primary or secondary)
    const matchesMuscle =
      ex.muscleGroup.toLowerCase() === targetMuscle.toLowerCase() ||
      ex.secondaryMuscles?.some((m) => m.toLowerCase() === targetMuscle.toLowerCase());
    if (!matchesMuscle) return false;

    // Equipment filtering
    if (profileEquipment === 'bodyweight') {
      return ex.equipment === 'Bodyweight';
    }
    if (profileEquipment === 'home-dumbbells') {
      return ex.equipment === 'Bodyweight' || ex.equipment === 'Dumbbell';
    }
    return true; // gym has all equipment
  });

  return (
    <BottomSheet
      isOpen={isOpen}
      onClose={onClose}
      title={
        <div className="flex items-center gap-2">
          <ArrowRightLeft size={16} className="text-[var(--cyan-primary,#00f2ff)]" />
          <span>TACTICAL SWAP // {targetMuscle.toUpperCase()}</span>
        </div>
      }
      ariaLabel="Select alternative exercise"
    >
      <div className="space-y-4">
        {currentEx && (
          <div className="p-3 rounded bg-white/5 border border-white/10 text-xs">
            <span className="text-gray-400 font-mono">Current Selection: </span>
            <span className="text-white font-bold">{currentEx.name}</span>
            <span className="text-gray-400 font-mono ml-2">({currentEx.equipment})</span>
          </div>
        )}

        <div className="text-xs text-gray-400 font-mono">
          Available alternatives compatible with your loadout ({availableAlternatives.length}):
        </div>

        <div className="space-y-2 max-h-[50vh] overflow-y-auto pr-1">
          {availableAlternatives.length === 0 ? (
            <div className="p-4 text-center text-sm text-gray-500 font-mono">
              No alternative {targetMuscle} exercises found for current equipment tier.
            </div>
          ) : (
            availableAlternatives.map((alt) => (
              <button
                key={alt.id}
                type="button"
                onClick={() => {
                  onSwap(currentExerciseId, alt.id);
                  onClose();
                }}
                className="w-full text-left p-3 rounded bg-[#0b101b] hover:bg-[rgba(0,242,255,0.08)] border border-white/10 hover:border-[var(--cyan-primary,#00f2ff)] transition-all flex items-center justify-between group"
                style={{ minHeight: 48 }}
              >
                <div>
                  <div className="text-sm font-bold text-white group-hover:text-[var(--cyan-primary,#00f2ff)]">
                    {alt.name}
                  </div>
                  <div className="text-xs text-gray-400 font-mono flex items-center gap-2 mt-0.5">
                    <span>{alt.equipment}</span>
                    <span>•</span>
                    <span>{alt.difficulty}</span>
                    <span>•</span>
                    <span>Def: {alt.defaultSets}×{alt.defaultReps}</span>
                  </div>
                </div>
                <Dumbbell size={16} className="text-gray-500 group-hover:text-[var(--cyan-primary,#00f2ff)] shrink-0 ml-2" />
              </button>
            ))
          )}
        </div>
      </div>
    </BottomSheet>
  );
}
