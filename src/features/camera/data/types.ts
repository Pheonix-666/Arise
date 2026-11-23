import { Landmark } from '../domain/types';

export interface PoseDetector {
  init(): Promise<void>;
  detect(videoElement: HTMLVideoElement, timestampMs: number): Landmark[] | null;
  dispose(): void;
  isReady(): boolean;
}
