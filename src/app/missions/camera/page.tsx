'use client';

import React, { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { useStore } from '@/store/useStore';
import { CameraView } from '@/features/camera';
import { SupportedExercise } from '@/features/camera/contracts';
import { EXERCISES } from '@/data/exercises';

function CameraContent() {
  const searchParams = useSearchParams();
  const rawExerciseId = searchParams.get('exerciseId') || 'push_up';
  const exerciseId: SupportedExercise =
    rawExerciseId === 'squat' || rawExerciseId === 'sit_up' ? rawExerciseId : 'push_up';

  const exercise = EXERCISES.find((e) => e.id === exerciseId);
  const exerciseName = exercise?.name ?? 'Exercise';

  const logSet = useStore((s) => s.logSet);
  const activeSession = useStore((s) => s.activeSession);
  const startWorkout = useStore((s) => s.startWorkout);
  const submitChallengeEntry = useStore((s) => s.social.submitChallengeEntry);
  const challengeId = searchParams.get('challengeId');

  const handleSaveSet = async (reps: number, avgConfidence: number, formFlags: string[]) => {
    if (challengeId) {
      await submitChallengeEntry(challengeId, reps, 60, 'camera', avgConfidence);
    }
    if (!activeSession.isActive) {
      startWorkout();
    }
    logSet({
      exerciseId,
      weight: 0,
      reps,
      verification: 'camera',
      avgConfidence,
      formFlags,
    });
  };

  return (
    <CameraView
      exercise={exerciseId}
      exerciseName={exerciseName}
      onSaveSet={handleSaveSet}
    />
  );
}

export default function CameraPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-[100dvh] bg-black text-cyan-400 font-mono text-sm">
          INITIALIZING OPTICAL SENSOR...
        </div>
      }
    >
      <CameraContent />
    </Suspense>
  );
}
