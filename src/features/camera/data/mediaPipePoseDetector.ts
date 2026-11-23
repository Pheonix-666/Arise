import { Landmark } from '../domain/types';
import { PoseDetector } from './types';

interface MediaPipeLandmarkerInstance {
  detectForVideo(
    video: HTMLVideoElement,
    timestamp: number
  ): {
    landmarks?: Array<Array<{ x: number; y: number; visibility?: number }>>;
  };
  close(): void;
}

export function createMediaPipePoseDetector(): PoseDetector {
  let landmarker: MediaPipeLandmarkerInstance | null = null;
  let isInitializing = false;

  return {
    async init(): Promise<void> {
      if (landmarker || isInitializing) return;
      isInitializing = true;
      try {
        const vision = await import('@mediapipe/tasks-vision');
        const wasmFileset = await vision.FilesetResolver.forVisionTasks('/mediapipe');

        try {
          landmarker = await vision.PoseLandmarker.createFromOptions(wasmFileset, {
            baseOptions: {
              modelAssetPath: '/mediapipe/pose_landmarker_lite.task',
              delegate: 'GPU',
            },
            runningMode: 'VIDEO',
            numPoses: 1,
            minPoseDetectionConfidence: 0.5,
            minPosePresenceConfidence: 0.5,
            minTrackingConfidence: 0.5,
          });
        } catch (gpuErr) {
          console.warn('[MediaPipePoseDetector] GPU delegate failed, falling back to CPU', gpuErr);
          landmarker = await vision.PoseLandmarker.createFromOptions(wasmFileset, {
            baseOptions: {
              modelAssetPath: '/mediapipe/pose_landmarker_lite.task',
              delegate: 'CPU',
            },
            runningMode: 'VIDEO',
            numPoses: 1,
            minPoseDetectionConfidence: 0.5,
            minPosePresenceConfidence: 0.5,
            minTrackingConfidence: 0.5,
          });
        }
      } finally {
        isInitializing = false;
      }
    },

    detect(videoElement: HTMLVideoElement, timestampMs: number): Landmark[] | null {
      if (!landmarker || videoElement.readyState < 2) return null;
      try {
        const res = landmarker.detectForVideo(videoElement, timestampMs);
        if (!res?.landmarks || res.landmarks.length === 0) return null;
        const pose = res.landmarks[0];
        return pose.map((lm: { x: number; y: number; visibility?: number }) => ({
          x: lm.x,
          y: lm.y,
          visibility: lm.visibility ?? 1.0,
        }));
      } catch {
        return null;
      }
    },

    dispose(): void {
      if (landmarker) {
        try {
          landmarker.close();
        } catch {
          // ignore cleanup errors
        }
        landmarker = null;
      }
    },

    isReady(): boolean {
      return landmarker !== null;
    },
  };
}
