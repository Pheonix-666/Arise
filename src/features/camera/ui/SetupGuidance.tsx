'use client';

import React from 'react';
import { SupportedExercise } from '../domain/types';
import { CheckCircle2, AlertCircle, Shield, Play, Loader2 } from 'lucide-react';

interface SetupGuidanceProps {
  exercise: SupportedExercise;
  exerciseName?: string;
  isReady: boolean;
  isModelReady: boolean;
  allowExerciseSwitch?: boolean;
  onSelectExercise?: (ex: SupportedExercise) => void;
  onStart: () => void;
  onManualFallback?: () => void;
}

const EXERCISE_LABELS: Record<SupportedExercise, string> = {
  push_up: 'Push-Ups',
  squat: 'Squats',
  sit_up: 'Sit-Ups',
};

const GUIDANCE: Record<SupportedExercise, { title: string; steps: string[]; missingHint: string }> = {
  push_up: {
    title: 'Push-up setup',
    steps: [
      'Prop phone low on the floor ~6 to 8 ft away.',
      'Face camera side-on in lateral profile.',
      'Keep head, shoulders, elbows, and hips in frame.',
    ],
    missingHint: 'Show full side profile (head, shoulders, elbows & hips).',
  },
  squat: {
    title: 'Squat setup',
    steps: [
      'Place phone at waist height ~6 to 10 ft away.',
      'Stand in side profile or a 45-degree angle.',
      'Keep hips, knees, and ankles visible throughout.',
    ],
    missingHint: 'Step back until hips, knees, and ankles are visible.',
  },
  sit_up: {
    title: 'Sit-up setup',
    steps: [
      'Prop phone on the floor ~6 to 8 ft away.',
      'Lie down in full lateral profile.',
      'Keep shoulders, hips, and knees inside the frame.',
    ],
    missingHint: 'Adjust angle so shoulders, hips, and knees stay in view.',
  },
};

export const SetupGuidance: React.FC<SetupGuidanceProps> = ({
  exercise,
  exerciseName,
  isReady,
  isModelReady,
  allowExerciseSwitch = false,
  onSelectExercise,
  onStart,
  onManualFallback,
}) => {
  const guide = GUIDANCE[exercise];

  return (
    <div className="cam-setup-overlay">
      <div className="cam-setup-header">
        <div className="cam-privacy-pill">
          <Shield size={13} />
          <span>On-device only · Video never leaves device</span>
        </div>
        <h2 className="cam-setup-title">
          {allowExerciseSwitch ? guide.title : exerciseName || guide.title}
        </h2>

        {allowExerciseSwitch && onSelectExercise && (
          <div className="cam-exercise-tabs" role="tablist" aria-label="Select camera exercise">
            {(['push_up', 'squat', 'sit_up'] as SupportedExercise[]).map((ex) => (
              <button
                key={ex}
                type="button"
                role="tab"
                aria-selected={exercise === ex}
                onClick={() => onSelectExercise(ex)}
                className={`cam-exercise-tab ${exercise === ex ? 'is-active' : ''}`}
              >
                {EXERCISE_LABELS[ex]}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="cam-setup-card">
        <div className="cam-checklist-label">Positioning checklist</div>
        <ul className="cam-checklist">
          {guide.steps.map((step, i) => (
            <li key={i} className="cam-checklist-item">
              <span className="cam-step-num">{i + 1}</span>
              <span>{step}</span>
            </li>
          ))}
        </ul>

        <div className="cam-status-row">
          {!isModelReady && (
            <div className="cam-status-banner is-waiting">
              <Loader2 size={16} />
              <span>Loading local pose model...</span>
            </div>
          )}

          <div className={`cam-status-banner ${isReady ? 'is-ready' : 'is-waiting'}`}>
            {isReady ? (
              <>
                <CheckCircle2 size={16} style={{ flexShrink: 0 }} />
                <span>Full body locked in frame. Ready to track.</span>
              </>
            ) : (
              <>
                <AlertCircle size={16} style={{ flexShrink: 0 }} />
                <span>{guide.missingHint}</span>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="cam-setup-footer">
        <button
          type="button"
          onClick={onStart}
          disabled={!isModelReady}
          className="cam-btn-start"
        >
          <Play size={18} fill="currentColor" />
          <span>{isModelReady ? 'Start 3s Countdown' : 'Loading Sensor...'}</span>
        </button>

        {onManualFallback && (
          <button type="button" onClick={onManualFallback} className="cam-btn-text">
            Log manually instead
          </button>
        )}
      </div>
    </div>
  );
};
