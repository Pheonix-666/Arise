import { describe, it, expect } from 'vitest';
import { createRepCounter } from './repCounter';
import { isExerciseBodyReady } from './geometry';
import { Landmark, POSE_LANDMARKS } from './types';

function createLandmarks(angles: {
  elbow?: number; // 0 to 180
  knee?: number;  // 0 to 180
  torso?: number; // 0 to 180
  bodyLine?: number;
  visibility?: number;
  headAboveElbow?: boolean;
}): Landmark[] {
  const vis = angles.visibility ?? 0.9;
  const lms: Landmark[] = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: vis }));

  // Arm for push_up: Shoulder(A) -> Elbow(B) -> Wrist(C)
  // Vertex B at (0.5, 0.3)
  lms[POSE_LANDMARKS.LEFT_ELBOW] = { x: 0.5, y: 0.3, visibility: vis };
  lms[POSE_LANDMARKS.RIGHT_ELBOW] = { x: 0.5, y: 0.3, visibility: 0.1 };
  // A at (0.3, 0.3) -> vector BA = (-0.2, 0)
  lms[POSE_LANDMARKS.LEFT_SHOULDER] = { x: 0.3, y: 0.3, visibility: vis };
  lms[POSE_LANDMARKS.RIGHT_SHOULDER] = { x: 0.3, y: 0.3, visibility: 0.1 };

  // Nose/Head position relative to elbow
  if (angles.headAboveElbow) {
    lms[POSE_LANDMARKS.NOSE] = { x: 0.3, y: 0.2, visibility: vis };
  } else {
    lms[POSE_LANDMARKS.NOSE] = { x: 0.3, y: 0.45, visibility: vis };
  }
  // C at (0.5 + 0.2 * cos(pi - phi), 0.3 + 0.2 * sin(pi - phi))
  const elbowPhi = ((angles.elbow ?? 165) * Math.PI) / 180;
  lms[POSE_LANDMARKS.LEFT_WRIST] = {
    x: 0.5 + 0.2 * Math.cos(Math.PI - elbowPhi),
    y: 0.3 + 0.2 * Math.sin(Math.PI - elbowPhi),
    visibility: vis,
  };

  // Leg for squat: Hip(A) -> Knee(B) -> Ankle(C)
  // Vertex B at (0.5, 0.6)
  lms[POSE_LANDMARKS.LEFT_KNEE] = { x: 0.5, y: 0.6, visibility: vis };
  lms[POSE_LANDMARKS.LEFT_HIP] = { x: 0.5, y: 0.4, visibility: vis }; // Hip is above knee
  const kneePhi = ((angles.knee ?? 165) * Math.PI) / 180;
  lms[POSE_LANDMARKS.LEFT_ANKLE] = {
    x: 0.5 + 0.2 * Math.sin(Math.PI - kneePhi),
    y: 0.6 + 0.2 * Math.cos(Math.PI - kneePhi),
    visibility: vis,
  };

  // Torso for sit_up: Shoulder(A) -> Hip(B) -> Knee(C)
  if (angles.torso !== undefined) {
    const torsoPhi = (angles.torso * Math.PI) / 180;
    lms[POSE_LANDMARKS.LEFT_HIP] = { x: 0.5, y: 0.5, visibility: vis };
    lms[POSE_LANDMARKS.LEFT_KNEE] = { x: 0.7, y: 0.5, visibility: vis }; // vector (0.2, 0)
    lms[POSE_LANDMARKS.LEFT_SHOULDER] = {
      x: 0.5 + 0.2 * Math.cos(torsoPhi),
      y: 0.5 + 0.2 * Math.sin(torsoPhi),
      visibility: vis,
    };
  }

  // Hip sag / pike check: Shoulder -> Hip -> Ankle line
  if (angles.bodyLine !== undefined) {
    lms[POSE_LANDMARKS.LEFT_HIP] = {
      x: 0.5,
      y: angles.bodyLine < 155 ? 0.38 : 0.22,
      visibility: vis,
    };
  }

  return lms;
}

describe('RepCounter Domain Engine', () => {
  it('counts clean push-up full cycle', () => {
    const counter = createRepCounter('push_up');

    // Start extended (> 160)
    let res = counter.processFrame(createLandmarks({ elbow: 165 }), 0);
    expect(res.reps).toBe(0);
    expect(res.currentPhase).toBe('up');

    // Descending (< 150)
    res = counter.processFrame(createLandmarks({ elbow: 130 }), 200);
    expect(res.currentPhase).toBe('descending');

    // Bottom reached (<= 90)
    res = counter.processFrame(createLandmarks({ elbow: 85 }), 400);
    expect(res.currentPhase).toBe('bottom');

    // Ascending (> 100)
    res = counter.processFrame(createLandmarks({ elbow: 120 }), 600);
    expect(res.currentPhase).toBe('ascending');

    // Complete return (> 160 and duration >= 600ms)
    res = counter.processFrame(createLandmarks({ elbow: 165 }), 800);
    expect(res.reps).toBe(1);
    expect(res.partialReps).toBe(0);
    expect(res.isUnverified).toBe(false);
  });

  it('rejects partial rep when depth is not reached', () => {
    const counter = createRepCounter('push_up');
    counter.processFrame(createLandmarks({ elbow: 165 }), 0);
    counter.processFrame(createLandmarks({ elbow: 120 }), 200);
    // Returns without reaching <= 90
    const res = counter.processFrame(createLandmarks({ elbow: 165 }), 700);
    expect(res.reps).toBe(0);
    expect(res.partialReps).toBe(1);
  });

  it('rejects push-up when head stays above elbow despite bent arms', () => {
    const counter = createRepCounter('push_up');
    counter.processFrame(createLandmarks({ elbow: 165 }), 0);
    // Arm bends to 85 degrees, but head stays high (above elbow)
    const downRes = counter.processFrame(createLandmarks({ elbow: 85, headAboveElbow: true }), 300);
    expect(downRes.currentPhase).toBe('descending');
    expect(downRes.formFlags).toContain('likely_insufficient_depth');

    // Return to lockout
    const upRes = counter.processFrame(createLandmarks({ elbow: 165 }), 700);
    expect(upRes.reps).toBe(0);
    expect(upRes.partialReps).toBe(1);
  });

  it('handles jitter around threshold with hysteresis', () => {
    const counter = createRepCounter('push_up');
    counter.processFrame(createLandmarks({ elbow: 165 }), 0);
    counter.processFrame(createLandmarks({ elbow: 145 }), 100);
    // Jitter around 146-148 stays descending
    const res = counter.processFrame(createLandmarks({ elbow: 148 }), 200);
    expect(res.currentPhase).toBe('descending');
  });

  it('ignores frames when landmarks have low visibility', () => {
    const counter = createRepCounter('push_up');
    counter.processFrame(createLandmarks({ elbow: 165 }), 0);
    const res = counter.processFrame(createLandmarks({ elbow: 80, visibility: 0.2 }), 400);
    expect(res.feedbackMessage).toContain('Align body');
  });

  it('flags anti-farm on implausibly fast reps (< 400ms)', () => {
    const counter = createRepCounter('push_up');
    counter.processFrame(createLandmarks({ elbow: 165 }), 0);
    counter.processFrame(createLandmarks({ elbow: 80 }), 100);
    const res = counter.processFrame(createLandmarks({ elbow: 165 }), 250);
    expect(res.isUnverified).toBe(true);
  });

  it('emits likely form feedback for hip sag and pike', () => {
    const counter = createRepCounter('push_up');
    counter.processFrame(createLandmarks({ elbow: 165 }), 0);
    const sagRes = counter.processFrame(createLandmarks({ elbow: 120, bodyLine: 140 }), 200);
    expect(sagRes.formFlags).toContain('likely_hip_sag');
  });

  it('counts clean squat reps', () => {
    const counter = createRepCounter('squat');
    counter.processFrame(createLandmarks({ knee: 170 }), 0);
    counter.processFrame(createLandmarks({ knee: 130 }), 300);
    counter.processFrame(createLandmarks({ knee: 95 }), 500);
    counter.processFrame(createLandmarks({ knee: 125 }), 700);
    const res = counter.processFrame(createLandmarks({ knee: 165 }), 900);
    expect(res.reps).toBe(1);
  });

  it('counts clean sit-up reps', () => {
    const counter = createRepCounter('sit_up');
    // Start extended (> 110)
    counter.processFrame(createLandmarks({ torso: 120 }), 0);
    // Ascending to top (< 70)
    counter.processFrame(createLandmarks({ torso: 90 }), 300);
    counter.processFrame(createLandmarks({ torso: 65 }), 500);
    // Returning down (> 110)
    counter.processFrame(createLandmarks({ torso: 95 }), 700);
    const res = counter.processFrame(createLandmarks({ torso: 115 }), 900);
    expect(res.reps).toBe(1);
  });

  it('validates exercise-specific full-body visibility readiness', () => {
    expect(isExerciseBodyReady(null, 'push_up')).toBe(false);
    expect(isExerciseBodyReady(createLandmarks({ visibility: 0.9 }), 'push_up')).toBe(true);
    expect(isExerciseBodyReady(createLandmarks({ visibility: 0.2 }), 'squat')).toBe(false);
  });
});
