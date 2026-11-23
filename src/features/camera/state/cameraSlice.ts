import { StateCreator } from 'zustand';
import { SupportedExercise, ExerciseThresholds } from '../domain/types';

export interface CameraSlice {
  camera: {
    lastUsedExercise: SupportedExercise;
    thresholdOverrides: Partial<Record<SupportedExercise, Partial<ExerciseThresholds>>>;
    isAudioEnabled: boolean;
    setLastUsedExercise: (exercise: SupportedExercise) => void;
    setThresholdOverride: (exercise: SupportedExercise, overrides: Partial<ExerciseThresholds>) => void;
    toggleAudio: (enabled?: boolean) => void;
  };
}

export const createCameraSlice: StateCreator<CameraSlice, [], [], CameraSlice> = (set) => ({
  camera: {
    lastUsedExercise: 'push_up',
    thresholdOverrides: {},
    isAudioEnabled: true,
    setLastUsedExercise: (exercise) =>
      set((state) => ({
        camera: { ...state.camera, lastUsedExercise: exercise },
      })),
    setThresholdOverride: (exercise, overrides) =>
      set((state) => ({
        camera: {
          ...state.camera,
          thresholdOverrides: {
            ...state.camera.thresholdOverrides,
            [exercise]: {
              ...state.camera.thresholdOverrides[exercise],
              ...overrides,
            },
          },
        },
      })),
    toggleAudio: (enabled) =>
      set((state) => ({
        camera: {
          ...state.camera,
          isAudioEnabled: enabled !== undefined ? enabled : !state.camera.isAudioEnabled,
        },
      })),
  },
});
