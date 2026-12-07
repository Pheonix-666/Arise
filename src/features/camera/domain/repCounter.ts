import {
  Landmark,
  SupportedExercise,
  RepPhase,
  FormFlag,
  ExerciseThresholds,
  RepCountResult,
  CameraSessionSummary,
  DEFAULT_THRESHOLDS,
  POSE_LANDMARKS,
} from './types';
import { calculateAngle, areLandmarksVisible, selectBestSide } from './geometry';

export interface RepCounterEngine {
  processFrame: (landmarks: Landmark[], timestampMs: number) => RepCountResult;
  getSummary: (durationSeconds?: number) => CameraSessionSummary;
  reset: () => void;
}

export type RepCounter = RepCounterEngine;

export function createRepCounter(
  exercise: SupportedExercise,
  customThresholds?: Partial<ExerciseThresholds>
): RepCounterEngine {
  const thresholds: ExerciseThresholds = {
    ...DEFAULT_THRESHOLDS[exercise],
    ...customThresholds,
  };

  let reps = 0;
  let partialReps = 0;
  let currentPhase: RepPhase = 'up';
  let repStartTimeMs = 0;
  let bottomReached = false;
  let lastRepEndTimeMs = 0;
  let lastRepDurationMs = 0;
  let isUnverified = false;
  let confidenceSum = 0;
  let confidenceCount = 0;
  const flagsHistogram: Record<FormFlag, number> = {
    likely_hip_sag: 0,
    likely_hip_pike: 0,
    likely_insufficient_depth: 0,
    likely_knee_cave: 0,
    likely_incomplete_range: 0,
  };
  const activeFlags: Set<FormFlag> = new Set();

  const getExerciseMetrics = (landmarks: Landmark[]) => {
    const side = selectBestSide(landmarks);
    const s = side === 'left' ? POSE_LANDMARKS.LEFT_SHOULDER : POSE_LANDMARKS.RIGHT_SHOULDER;
    const e = side === 'left' ? POSE_LANDMARKS.LEFT_ELBOW : POSE_LANDMARKS.RIGHT_ELBOW;
    const w = side === 'left' ? POSE_LANDMARKS.LEFT_WRIST : POSE_LANDMARKS.RIGHT_WRIST;
    const h = side === 'left' ? POSE_LANDMARKS.LEFT_HIP : POSE_LANDMARKS.RIGHT_HIP;
    const k = side === 'left' ? POSE_LANDMARKS.LEFT_KNEE : POSE_LANDMARKS.RIGHT_KNEE;
    const a = side === 'left' ? POSE_LANDMARKS.LEFT_ANKLE : POSE_LANDMARKS.RIGHT_ANKLE;

    let mainAngle = 180;
    let requiredIndices: number[] = [s, h, k];

    if (exercise === 'push_up') {
      requiredIndices = [s, e, w, h, a];
      mainAngle = calculateAngle(landmarks[s], landmarks[e], landmarks[w]);
    } else if (exercise === 'squat') {
      requiredIndices = [h, k, a];
      mainAngle = calculateAngle(landmarks[h], landmarks[k], landmarks[a]);
    } else if (exercise === 'sit_up') {
      requiredIndices = [s, h, k];
      mainAngle = calculateAngle(landmarks[s], landmarks[h], landmarks[k]);
    }

    const visible = areLandmarksVisible(landmarks, requiredIndices, thresholds.minVisibility);
    const avgConf = requiredIndices.reduce((acc, idx) => acc + (landmarks[idx]?.visibility ?? 1), 0) / requiredIndices.length;

    // Form checks
    const flags: FormFlag[] = [];
    let headBelowElbow = true;
    if (visible && exercise === 'push_up') {
      const bodyLineAngle = calculateAngle(landmarks[s], landmarks[h], landmarks[a]);
      if (bodyLineAngle < 155) flags.push('likely_hip_sag');
      else if (bodyLineAngle > 195) flags.push('likely_hip_pike');

      // Head-below-elbow depth rule for bodyweight pushups:
      // In camera Y coords (0 at top, 1 at floor), head must descend to or below elbow
      const head = landmarks[POSE_LANDMARKS.NOSE];
      if (head && landmarks[e]) {
        headBelowElbow = head.y >= (landmarks[e].y - 0.02);
        if (!headBelowElbow && mainAngle < 110) {
          flags.push('likely_insufficient_depth');
        }
      }
    }

    return { mainAngle, visible, avgConf, flags, headBelowElbow };
  };

  const processFrame = (landmarks: Landmark[], timestampMs: number): RepCountResult => {
    activeFlags.clear();
    const { mainAngle, visible, avgConf, flags, headBelowElbow } = getExerciseMetrics(landmarks);

    if (!visible) {
      return {
        reps, partialReps, currentPhase, currentAngle: mainAngle,
        formFlags: [], avgConfidence: confidenceCount ? confidenceSum / confidenceCount : 0,
        lastRepDurationMs, isUnverified, feedbackMessage: 'Align body within camera view',
      };
    }

    confidenceSum += avgConf;
    confidenceCount++;
    flags.forEach((f) => { activeFlags.add(f); flagsHistogram[f]++; });

    // State machine logic
    if (exercise === 'push_up' || exercise === 'squat') {
      if (currentPhase === 'up') {
        if (mainAngle < thresholds.upAngle - 10) {
          currentPhase = 'descending';
          repStartTimeMs = timestampMs;
          bottomReached = false;
        }
      }
      if (currentPhase === 'descending') {
        const depthAchieved = exercise === 'push_up'
          ? (mainAngle <= thresholds.downAngle && headBelowElbow)
          : (mainAngle <= thresholds.downAngle);

        if (depthAchieved) {
          currentPhase = 'bottom';
          bottomReached = true;
        } else if (mainAngle >= thresholds.upAngle - 5) {
          // Returned without reaching depth -> partial
          partialReps++;
          currentPhase = 'up';
          flagsHistogram.likely_insufficient_depth++;
          activeFlags.add('likely_insufficient_depth');
        }
      }
      if (currentPhase === 'bottom') {
        if (mainAngle > thresholds.downAngle + 10) {
          currentPhase = 'ascending';
        }
      }
      if (currentPhase === 'ascending') {
        if (mainAngle >= thresholds.upAngle) {
          const duration = timestampMs - repStartTimeMs;
          lastRepDurationMs = duration;
          // Anti-farm: reject implausible rep rate
          const timeSinceLast = timestampMs - lastRepEndTimeMs;
          if (duration < 400 || (lastRepEndTimeMs > 0 && timeSinceLast < 400)) {
            isUnverified = true;
          }
          if (bottomReached && duration >= thresholds.minRepDurationMs) {
            reps++;
          } else {
            partialReps++;
          }
          lastRepEndTimeMs = timestampMs;
          currentPhase = 'up';
          bottomReached = false;
        }
      }
    } else if (exercise === 'sit_up') {
      // Sit-up: starts down (extended, > 110 deg), ascends to top (< 70 deg)
      if (currentPhase === 'up') {
        if (mainAngle < thresholds.downAngle - 10) {
          currentPhase = 'ascending';
          repStartTimeMs = timestampMs;
          bottomReached = false;
        }
      }
      if (currentPhase === 'ascending') {
        if (mainAngle <= thresholds.upAngle) {
          currentPhase = 'bottom';
          bottomReached = true;
        } else if (mainAngle >= thresholds.downAngle) {
          partialReps++;
          currentPhase = 'up';
          flagsHistogram.likely_incomplete_range++;
          activeFlags.add('likely_incomplete_range');
        }
      }
      if (currentPhase === 'bottom') {
        if (mainAngle > thresholds.upAngle + 10) {
          currentPhase = 'descending';
        }
      }
      if (currentPhase === 'descending') {
        if (mainAngle >= thresholds.downAngle) {
          const duration = timestampMs - repStartTimeMs;
          lastRepDurationMs = duration;
          if (duration < 400) isUnverified = true;
          if (bottomReached && duration >= thresholds.minRepDurationMs) reps++;
          else partialReps++;
          currentPhase = 'up';
          bottomReached = false;
        }
      }
    }

    let feedbackMessage = 'Form stable';
    if (activeFlags.has('likely_hip_sag')) feedbackMessage = 'Likely hip sag: brace core';
    else if (activeFlags.has('likely_hip_pike')) feedbackMessage = 'Likely hip pike: keep spine straight';
    else if (activeFlags.has('likely_insufficient_depth')) feedbackMessage = 'Lower head below elbow for full depth';
    else if (activeFlags.has('likely_incomplete_range')) feedbackMessage = 'Incomplete range: curl further';

    return {
      reps, partialReps, currentPhase, currentAngle: mainAngle,
      formFlags: Array.from(activeFlags),
      avgConfidence: confidenceCount ? confidenceSum / confidenceCount : 0,
      lastRepDurationMs, isUnverified, feedbackMessage,
    };
  };

  const getSummary = (durationSeconds?: number): CameraSessionSummary => ({
    countedReps: reps,
    partialReps,
    avgConfidence: confidenceCount ? confidenceSum / confidenceCount : 0,
    flagsHistogram: { ...flagsHistogram },
    durationSeconds: Math.max(1, durationSeconds ?? Math.round((lastRepEndTimeMs - repStartTimeMs) / 1000) ?? 1),
    isUnverified,
  });

  const reset = () => {
    reps = 0; partialReps = 0; currentPhase = 'up';
    bottomReached = false; isUnverified = false;
    confidenceSum = 0; confidenceCount = 0;
  };

  return { processFrame, getSummary, reset };
}
