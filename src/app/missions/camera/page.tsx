'use client';

import React, { Suspense, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useStore } from '@/store/useStore';
import { CameraView } from '@/features/camera';
import {
  SupportedExercise,
  RepCounterEngine,
  Landmark,
} from '@/features/camera/contracts';
import {
  DRILLS,
  createBoxingPunchCounter,
  createTaekwondoKickCounter,
} from '@/features/martial/contracts';
import { EXERCISES } from '@/data/exercises';

function createMartialCounterAdapter(disciplineId: string): RepCounterEngine {
  const engine =
    disciplineId === 'taekwondo'
      ? createTaekwondoKickCounter()
      : createBoxingPunchCounter();
  const startMs = Date.now();

  return {
    processFrame(landmarks: Landmark[], timestampMs: number) {
      const res = engine.processFrame(landmarks, timestampMs);
      return {
        reps: res.strikes,
        partialReps: 0,
        currentPhase: res.activeSide !== 'none' ? 'bottom' : 'up',
        currentAngle: 0,
        formFlags: [],
        avgConfidence: 0.9,
        lastRepDurationMs: 0,
        isUnverified: false,
        feedbackMessage: res.feedback,
      };
    },
    getSummary(durationSeconds?: number) {
      return {
        countedReps: engine.getCount(),
        partialReps: 0,
        avgConfidence: 0.9,
        flagsHistogram: {
          likely_hip_sag: 0,
          likely_hip_pike: 0,
          likely_insufficient_depth: 0,
          likely_knee_cave: 0,
          likely_incomplete_range: 0,
        },
        durationSeconds:
          durationSeconds ?? Math.max(1, Math.round((Date.now() - startMs) / 1000)),
        isUnverified: false,
      };
    },
    reset() {
      engine.reset();
    },
  };
}

function CameraContent() {
  const searchParams = useSearchParams();
  const martialDrillId = searchParams.get('martialDrill');
  const challengeId = searchParams.get('challengeId');
  const fromParam = searchParams.get('from');
  const rawExerciseId = searchParams.get('exerciseId');

  const lastUsedExercise = useStore((s) => s.camera.lastUsedExercise);
  const setLastUsedExercise = useStore((s) => s.camera.setLastUsedExercise);
  const isAudioEnabled = useStore((s) => s.camera.isAudioEnabled);
  const toggleCameraAudio = useStore((s) => s.camera.toggleAudio);

  const martialDrill = useMemo(
    () => (martialDrillId ? DRILLS.find((d) => d.id === martialDrillId) : undefined),
    [martialDrillId]
  );

  const initialExercise: SupportedExercise =
    rawExerciseId === 'squat' || rawExerciseId === 'sit_up' || rawExerciseId === 'push_up'
      ? rawExerciseId
      : lastUsedExercise || 'push_up';

  const [selectedExercise, setSelectedExercise] = useState<SupportedExercise>(initialExercise);

  const exercise = EXERCISES.find((e) => e.id === selectedExercise);
  const exerciseName = martialDrill ? martialDrill.name : exercise?.name;

  const customCounter = useMemo(
    () => (martialDrill ? createMartialCounterAdapter(martialDrill.disciplineId) : undefined),
    [martialDrill]
  );

  const logSet = useStore((s) => s.logSet);
  const activeSession = useStore((s) => s.activeSession);
  const startWorkout = useStore((s) => s.startWorkout);
  const submitChallengeEntry = useStore((s) => s.social.submitChallengeEntry);
  const recordMartialSession = useStore((s) => s.martial.recordMartialSession);

  const backHref = martialDrill
    ? '/martial'
    : challengeId
      ? '/arena'
      : fromParam === 'raid' || activeSession.isActive
        ? '/missions/raid'
        : '/missions';

  const handleSaveSet = async (
    reps: number,
    avgConfidence: number,
    formFlags: string[],
    wasAdjusted?: boolean
  ) => {
    const verification = wasAdjusted ? 'manual' : 'camera';

    if (martialDrill) {
      recordMartialSession(
        {
          drillId: martialDrill.id,
          disciplineId: martialDrill.disciplineId,
          roundsCompleted: martialDrill.rounds,
          repsCompleted: reps,
          durationSeconds: 60,
          verification,
          xpEarned: martialDrill.baseXp,
        },
        martialDrill.primaryStat
      );
      return;
    }

    if (challengeId) {
      await submitChallengeEntry(challengeId, reps, 60, verification, avgConfidence);
    }
    if (!activeSession.isActive) {
      startWorkout();
    }
    logSet({
      exerciseId: selectedExercise,
      weight: 0,
      reps,
      verification,
      avgConfidence,
      formFlags,
    });
  };

  return (
    <CameraView
      exercise={selectedExercise}
      exerciseName={exerciseName}
      backHref={backHref}
      customCounter={customCounter}
      allowExerciseSwitch={!martialDrill && !challengeId && !rawExerciseId}
      initialAudioEnabled={isAudioEnabled}
      onAudioToggle={(enabled) => toggleCameraAudio(enabled)}
      onExerciseChange={(ex) => {
        setSelectedExercise(ex);
        setLastUsedExercise(ex);
      }}
      onSaveSet={handleSaveSet}
    />
  );
}

export default function CameraPage() {
  return (
    <Suspense
      fallback={
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            minHeight: '100dvh',
            background: '#030508',
            color: '#00f2ff',
            fontFamily: 'var(--font-mono)',
            fontSize: '14px',
          }}
        >
          Initializing optical sensor...
        </div>
      }
    >
      <CameraContent />
    </Suspense>
  );
}
