export interface Landmark {
  x: number;
  y: number;
  z?: number;
  visibility?: number;
}

export type SupportedExercise = 'push_up' | 'squat' | 'sit_up';

export type RepPhase = 'up' | 'descending' | 'bottom' | 'ascending' | 'complete';

export type FormFlag =
  | 'likely_hip_sag'
  | 'likely_hip_pike'
  | 'likely_insufficient_depth'
  | 'likely_knee_cave'
  | 'likely_incomplete_range';

export interface ExerciseThresholds {
  downAngle: number;
  upAngle: number;
  minRepDurationMs: number;
  minVisibility: number;
}

export const DEFAULT_THRESHOLDS: Record<SupportedExercise, ExerciseThresholds> = {
  push_up: { downAngle: 90, upAngle: 160, minRepDurationMs: 600, minVisibility: 0.6 },
  squat: { downAngle: 100, upAngle: 160, minRepDurationMs: 600, minVisibility: 0.6 },
  sit_up: { upAngle: 70, downAngle: 110, minRepDurationMs: 600, minVisibility: 0.6 },
};

export interface RepCountResult {
  reps: number;
  partialReps: number;
  currentPhase: RepPhase;
  currentAngle: number;
  formFlags: FormFlag[];
  avgConfidence: number;
  lastRepDurationMs: number;
  isUnverified: boolean;
  feedbackMessage?: string;
}

export interface CameraSessionSummary {
  countedReps: number;
  partialReps: number;
  avgConfidence: number;
  flagsHistogram: Record<FormFlag, number>;
  durationSeconds: number;
  isUnverified: boolean;
}

// MediaPipe 33 Landmark Indices Reference
export const POSE_LANDMARKS = {
  NOSE: 0,
  LEFT_SHOULDER: 11,
  RIGHT_SHOULDER: 12,
  LEFT_ELBOW: 13,
  RIGHT_ELBOW: 14,
  LEFT_WRIST: 15,
  RIGHT_WRIST: 16,
  LEFT_HIP: 23,
  RIGHT_HIP: 24,
  LEFT_KNEE: 25,
  RIGHT_KNEE: 26,
  LEFT_ANKLE: 27,
  RIGHT_ANKLE: 28,
} as const;
