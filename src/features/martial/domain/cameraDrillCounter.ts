import {
  Landmark,
  POSE_LANDMARKS,
  calculateAngle,
  areLandmarksVisible,
} from '@/features/camera/contracts';

export interface MartialCounterResult {
  strikes: number;
  lastActionTimeMs: number;
  activeSide: 'left' | 'right' | 'none';
  feedback: string;
}

export function createBoxingPunchCounter() {
  let strikeCount = 0;
  let leftExtended = false;
  let rightExtended = false;
  let lastPunchTimeMs = 0;

  return {
    processFrame(landmarks: Landmark[], timestampMs: number): MartialCounterResult {
      if (!landmarks || landmarks.length < 33) {
        return { strikes: strikeCount, lastActionTimeMs: lastPunchTimeMs, activeSide: 'none', feedback: 'Align body' };
      }

      // Check left arm
      const leftVisible = areLandmarksVisible(landmarks, [
        POSE_LANDMARKS.LEFT_SHOULDER,
        POSE_LANDMARKS.LEFT_ELBOW,
        POSE_LANDMARKS.LEFT_WRIST,
      ], 0.5);

      // Check right arm
      const rightVisible = areLandmarksVisible(landmarks, [
        POSE_LANDMARKS.RIGHT_SHOULDER,
        POSE_LANDMARKS.RIGHT_ELBOW,
        POSE_LANDMARKS.RIGHT_WRIST,
      ], 0.5);

      let activeSide: 'left' | 'right' | 'none' = 'none';

      if (leftVisible) {
        const leftElbowAngle = calculateAngle(
          landmarks[POSE_LANDMARKS.LEFT_SHOULDER],
          landmarks[POSE_LANDMARKS.LEFT_ELBOW],
          landmarks[POSE_LANDMARKS.LEFT_WRIST]
        );

        if (!leftExtended && leftElbowAngle > 140 && (lastPunchTimeMs === 0 || timestampMs - lastPunchTimeMs > 250)) {
          leftExtended = true;
          activeSide = 'left';
        } else if (leftExtended && leftElbowAngle < 100) {
          leftExtended = false;
          strikeCount++;
          lastPunchTimeMs = timestampMs;
          activeSide = 'left';
        }
      }

      if (rightVisible) {
        const rightElbowAngle = calculateAngle(
          landmarks[POSE_LANDMARKS.RIGHT_SHOULDER],
          landmarks[POSE_LANDMARKS.RIGHT_ELBOW],
          landmarks[POSE_LANDMARKS.RIGHT_WRIST]
        );

        if (!rightExtended && rightElbowAngle > 140 && (lastPunchTimeMs === 0 || timestampMs - lastPunchTimeMs > 250)) {
          rightExtended = true;
          activeSide = 'right';
        } else if (rightExtended && rightElbowAngle < 100) {
          rightExtended = false;
          strikeCount++;
          lastPunchTimeMs = timestampMs;
          activeSide = 'right';
        }
      }

      return {
        strikes: strikeCount,
        lastActionTimeMs: lastPunchTimeMs,
        activeSide,
        feedback: strikeCount > 0 ? 'Strikes Registered' : 'Snap punches out & retract',
      };
    },

    getCount(): number {
      return strikeCount;
    },

    reset(): void {
      strikeCount = 0;
      leftExtended = false;
      rightExtended = false;
      lastPunchTimeMs = 0;
    },
  };
}

export function createTaekwondoKickCounter() {
  let kickCount = 0;
  let legElevated = false;
  let lastKickTimeMs = 0;

  return {
    processFrame(landmarks: Landmark[], timestampMs: number): MartialCounterResult {
      if (!landmarks || landmarks.length < 33) {
        return { strikes: kickCount, lastActionTimeMs: lastKickTimeMs, activeSide: 'none', feedback: 'Align body' };
      }

      const leftVis = areLandmarksVisible(landmarks, [
        POSE_LANDMARKS.LEFT_HIP,
        POSE_LANDMARKS.LEFT_KNEE,
        POSE_LANDMARKS.LEFT_ANKLE,
      ], 0.5);

      if (!leftVis) {
        return { strikes: kickCount, lastActionTimeMs: lastKickTimeMs, activeSide: 'none', feedback: 'Legs not visible' };
      }

      const hip = landmarks[POSE_LANDMARKS.LEFT_HIP];
      const ankle = landmarks[POSE_LANDMARKS.LEFT_ANKLE];
      const kneeAngle = calculateAngle(
        landmarks[POSE_LANDMARKS.LEFT_HIP],
        landmarks[POSE_LANDMARKS.LEFT_KNEE],
        landmarks[POSE_LANDMARKS.LEFT_ANKLE]
      );

      // In normalized canvas coordinates, Y increases downward.
      // High kick means ankle.y is near or above hip.y (ankle.y <= hip.y + 0.15)
      const isHigh = ankle.y <= hip.y + 0.15 && kneeAngle > 120;

      if (!legElevated && isHigh && (lastKickTimeMs === 0 || timestampMs - lastKickTimeMs > 400)) {
        legElevated = true;
      } else if (legElevated && ankle.y > hip.y + 0.25) {
        legElevated = false;
        kickCount++;
        lastKickTimeMs = timestampMs;
      }

      return {
        strikes: kickCount,
        lastActionTimeMs: lastKickTimeMs,
        activeSide: legElevated ? 'left' : 'none',
        feedback: kickCount > 0 ? 'Kicks Registered' : 'Elevate kick above waist',
      };
    },

    getCount(): number {
      return kickCount;
    },

    reset(): void {
      kickCount = 0;
      legElevated = false;
      lastKickTimeMs = 0;
    },
  };
}
