import { Landmark, POSE_LANDMARKS, SupportedExercise } from './types';

export function calculateAngle(a: Landmark, b: Landmark, c: Landmark): number {
  const v1 = { x: a.x - b.x, y: a.y - b.y };
  const v2 = { x: c.x - b.x, y: c.y - b.y };

  const dot = v1.x * v2.x + v1.y * v2.y;
  const mag1 = Math.sqrt(v1.x * v1.x + v1.y * v1.y);
  const mag2 = Math.sqrt(v2.x * v2.x + v2.y * v2.y);

  if (mag1 === 0 || mag2 === 0) return 0;
  const cosine = Math.max(-1, Math.min(1, dot / (mag1 * mag2)));
  return Math.round((Math.acos(cosine) * 180) / Math.PI);
}

export function exponentialSmoothing(
  prev: Landmark[],
  curr: Landmark[],
  alpha: number = 0.65
): Landmark[] {
  if (!prev || prev.length === 0) return curr;
  return curr.map((c, i) => {
    const p = prev[i];
    if (!p) return c;
    return {
      x: alpha * c.x + (1 - alpha) * p.x,
      y: alpha * c.y + (1 - alpha) * p.y,
      z: c.z !== undefined && p.z !== undefined ? alpha * c.z + (1 - alpha) * p.z : c.z,
      visibility: c.visibility !== undefined && p.visibility !== undefined
        ? alpha * c.visibility + (1 - alpha) * p.visibility
        : c.visibility,
    };
  });
}

export function areLandmarksVisible(
  landmarks: Landmark[],
  indices: number[],
  threshold: number = 0.6
): boolean {
  if (!landmarks || landmarks.length === 0) return false;
  return indices.every((idx) => {
    const lm = landmarks[idx];
    return Boolean(lm && (lm.visibility === undefined || lm.visibility >= threshold));
  });
}

export function selectBestSide(landmarks: Landmark[]): 'left' | 'right' {
  const leftIndices = [
    POSE_LANDMARKS.LEFT_SHOULDER,
    POSE_LANDMARKS.LEFT_ELBOW,
    POSE_LANDMARKS.LEFT_WRIST,
    POSE_LANDMARKS.LEFT_HIP,
    POSE_LANDMARKS.LEFT_KNEE,
    POSE_LANDMARKS.LEFT_ANKLE,
  ];
  const rightIndices = [
    POSE_LANDMARKS.RIGHT_SHOULDER,
    POSE_LANDMARKS.RIGHT_ELBOW,
    POSE_LANDMARKS.RIGHT_WRIST,
    POSE_LANDMARKS.RIGHT_HIP,
    POSE_LANDMARKS.RIGHT_KNEE,
    POSE_LANDMARKS.RIGHT_ANKLE,
  ];

  const avgVis = (indices: number[]) => {
    const sum = indices.reduce((acc, idx) => acc + (landmarks[idx]?.visibility ?? 1), 0);
    return sum / indices.length;
  };

  return avgVis(leftIndices) >= avgVis(rightIndices) ? 'left' : 'right';
}

export function isExerciseBodyReady(
  landmarks: Landmark[] | null,
  exercise: SupportedExercise,
  threshold: number = 0.55
): boolean {
  if (!landmarks || landmarks.length === 0) return false;

  if (exercise === 'push_up') {
    const noseOk = areLandmarksVisible(landmarks, [POSE_LANDMARKS.NOSE], threshold);
    const leftOk = areLandmarksVisible(
      landmarks,
      [
        POSE_LANDMARKS.LEFT_SHOULDER,
        POSE_LANDMARKS.LEFT_ELBOW,
        POSE_LANDMARKS.LEFT_WRIST,
        POSE_LANDMARKS.LEFT_HIP,
      ],
      threshold
    );
    const rightOk = areLandmarksVisible(
      landmarks,
      [
        POSE_LANDMARKS.RIGHT_SHOULDER,
        POSE_LANDMARKS.RIGHT_ELBOW,
        POSE_LANDMARKS.RIGHT_WRIST,
        POSE_LANDMARKS.RIGHT_HIP,
      ],
      threshold
    );
    return noseOk && (leftOk || rightOk);
  }

  if (exercise === 'squat') {
    const leftOk = areLandmarksVisible(
      landmarks,
      [POSE_LANDMARKS.LEFT_HIP, POSE_LANDMARKS.LEFT_KNEE, POSE_LANDMARKS.LEFT_ANKLE],
      threshold
    );
    const rightOk = areLandmarksVisible(
      landmarks,
      [POSE_LANDMARKS.RIGHT_HIP, POSE_LANDMARKS.RIGHT_KNEE, POSE_LANDMARKS.RIGHT_ANKLE],
      threshold
    );
    return leftOk || rightOk;
  }

  // sit_up
  const leftOk = areLandmarksVisible(
    landmarks,
    [POSE_LANDMARKS.LEFT_SHOULDER, POSE_LANDMARKS.LEFT_HIP, POSE_LANDMARKS.LEFT_KNEE],
    threshold
  );
  const rightOk = areLandmarksVisible(
    landmarks,
    [POSE_LANDMARKS.RIGHT_SHOULDER, POSE_LANDMARKS.RIGHT_HIP, POSE_LANDMARKS.RIGHT_KNEE],
    threshold
  );
  return leftOk || rightOk;
}
