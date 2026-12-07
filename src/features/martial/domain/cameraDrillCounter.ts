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
        return {
          strikes: strikeCount,
          lastActionTimeMs: lastPunchTimeMs,
          activeSide: 'none',
          feedback: 'Align upper body in camera frame',
        };
      }

      const leftVisible = areLandmarksVisible(
        landmarks,
        [POSE_LANDMARKS.LEFT_SHOULDER, POSE_LANDMARKS.LEFT_ELBOW, POSE_LANDMARKS.LEFT_WRIST],
        0.5
      );
      const rightVisible = areLandmarksVisible(
        landmarks,
        [POSE_LANDMARKS.RIGHT_SHOULDER, POSE_LANDMARKS.RIGHT_ELBOW, POSE_LANDMARKS.RIGHT_WRIST],
        0.5
      );

      let activeSide: 'left' | 'right' | 'none' = 'none';
      let guardDropWarning = false;

      const isGuardUp = (side: 'left' | 'right'): boolean => {
        const sIdx = side === 'left' ? POSE_LANDMARKS.LEFT_SHOULDER : POSE_LANDMARKS.RIGHT_SHOULDER;
        const eIdx = side === 'left' ? POSE_LANDMARKS.LEFT_ELBOW : POSE_LANDMARKS.RIGHT_ELBOW;
        const wIdx = side === 'left' ? POSE_LANDMARKS.LEFT_WRIST : POSE_LANDMARKS.RIGHT_WRIST;
        const elbowAngle = calculateAngle(landmarks[sIdx], landmarks[eIdx], landmarks[wIdx]);
        return elbowAngle < 120 && landmarks[wIdx].y <= landmarks[sIdx].y + 0.14;
      };

      if (leftVisible) {
        const leftElbowAngle = calculateAngle(
          landmarks[POSE_LANDMARKS.LEFT_SHOULDER],
          landmarks[POSE_LANDMARKS.LEFT_ELBOW],
          landmarks[POSE_LANDMARKS.LEFT_WRIST]
        );

        if (!leftExtended && leftElbowAngle > 140 && (lastPunchTimeMs === 0 || timestampMs - lastPunchTimeMs > 250)) {
          leftExtended = true;
          activeSide = 'left';
          if (rightVisible && !isGuardUp('right')) guardDropWarning = true;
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
          if (leftVisible && !isGuardUp('left')) guardDropWarning = true;
        } else if (rightExtended && rightElbowAngle < 100) {
          rightExtended = false;
          strikeCount++;
          lastPunchTimeMs = timestampMs;
          activeSide = 'right';
        }
      }

      let feedback = 'Snap punches out & retract';
      if (guardDropWarning) {
        feedback = 'Guard dropped: keep non-punching hand high';
      } else if (strikeCount > 0) {
        feedback = 'Clean extension — maintain guard';
      }

      return {
        strikes: strikeCount,
        lastActionTimeMs: lastPunchTimeMs,
        activeSide,
        feedback,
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
  let leftElevated = false;
  let rightElevated = false;
  let lastKickTimeMs = 0;

  return {
    processFrame(landmarks: Landmark[], timestampMs: number): MartialCounterResult {
      if (!landmarks || landmarks.length < 33) {
        return {
          strikes: kickCount,
          lastActionTimeMs: lastKickTimeMs,
          activeSide: 'none',
          feedback: 'Step back so hips and ankles stay in view',
        };
      }

      const leftVis = areLandmarksVisible(
        landmarks,
        [POSE_LANDMARKS.LEFT_HIP, POSE_LANDMARKS.LEFT_KNEE, POSE_LANDMARKS.LEFT_ANKLE],
        0.5
      );
      const rightVis = areLandmarksVisible(
        landmarks,
        [POSE_LANDMARKS.RIGHT_HIP, POSE_LANDMARKS.RIGHT_KNEE, POSE_LANDMARKS.RIGHT_ANKLE],
        0.5
      );

      if (!leftVis && !rightVis) {
        return {
          strikes: kickCount,
          lastActionTimeMs: lastKickTimeMs,
          activeSide: 'none',
          feedback: 'Legs not visible in frame',
        };
      }

      let activeSide: 'left' | 'right' | 'none' = 'none';
      let needsStraighterExtension = false;

      const checkLeg = (
        side: 'left' | 'right',
        hipIdx: number,
        kneeIdx: number,
        ankleIdx: number,
        elevated: boolean
      ): boolean => {
        const hip = landmarks[hipIdx];
        const ankle = landmarks[ankleIdx];
        const kneeAngle = calculateAngle(hip, landmarks[kneeIdx], ankle);
        const isHighEnough = ankle.y <= hip.y + 0.15;

        if (!elevated && isHighEnough && (lastKickTimeMs === 0 || timestampMs - lastKickTimeMs > 400)) {
          if (kneeAngle > 120) {
            activeSide = side;
            return true;
          }
          needsStraighterExtension = true;
        } else if (elevated && ankle.y > hip.y + 0.25) {
          kickCount++;
          lastKickTimeMs = timestampMs;
          activeSide = side;
          return false;
        } else if (elevated) {
          activeSide = side;
        }
        return elevated;
      };

      if (leftVis) {
        leftElevated = checkLeg(
          'left',
          POSE_LANDMARKS.LEFT_HIP,
          POSE_LANDMARKS.LEFT_KNEE,
          POSE_LANDMARKS.LEFT_ANKLE,
          leftElevated
        );
      }

      if (rightVis) {
        rightElevated = checkLeg(
          'right',
          POSE_LANDMARKS.RIGHT_HIP,
          POSE_LANDMARKS.RIGHT_KNEE,
          POSE_LANDMARKS.RIGHT_ANKLE,
          rightElevated
        );
      }

      let feedback = 'Chamber knee and snap kick above waist';
      if (needsStraighterExtension) {
        feedback = 'Extend knee straighter at kick apex';
      } else if (activeSide !== 'none' || kickCount > 0) {
        feedback = 'Clean high kick — control chamber return';
      }

      return {
        strikes: kickCount,
        lastActionTimeMs: lastKickTimeMs,
        activeSide,
        feedback,
      };
    },

    getCount(): number {
      return kickCount;
    },

    reset(): void {
      kickCount = 0;
      leftElevated = false;
      rightElevated = false;
      lastKickTimeMs = 0;
    },
  };
}
