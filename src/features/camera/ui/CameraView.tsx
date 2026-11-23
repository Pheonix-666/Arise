'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  SupportedExercise,
  Landmark,
  RepCountResult,
  CameraSessionSummary,
} from '../domain/types';
import { exponentialSmoothing } from '../domain/geometry';
import { createRepCounter, RepCounter } from '../domain/repCounter';
import { createMediaPipePoseDetector } from '../data/mediaPipePoseDetector';
import { SkeletonCanvas } from './SkeletonCanvas';
import { SetupGuidance } from './SetupGuidance';
import { CameraPermissionCard } from './CameraPermissionCard';
import { FinishCameraSummaryModal } from './FinishCameraSummaryModal';
import { ArrowLeft, Volume2, VolumeX, SwitchCamera, StopCircle } from 'lucide-react';

interface CameraViewProps {
  exercise: SupportedExercise;
  exerciseName?: string;
  onSaveSet: (reps: number, avgConfidence: number, formFlags: string[]) => void;
}

export const CameraView: React.FC<CameraViewProps> = ({
  exercise,
  exerciseName = 'Exercise',
  onSaveSet,
}) => {
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement>(null);

  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [permissionError, setPermissionError] = useState<
    'denied' | 'not_found' | 'insecure' | 'unknown' | null
  >(null);

  const [isCalibrating, setIsCalibrating] = useState(true);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [landmarks, setLandmarks] = useState<Landmark[] | null>(null);
  const [repResult, setRepResult] = useState<RepCountResult>({
    reps: 0, partialReps: 0, currentPhase: 'up', currentAngle: 180,
    formFlags: [], avgConfidence: 0, lastRepDurationMs: 0, isUnverified: false,
  });

  const [isFinished, setIsFinished] = useState(false);
  const [sessionSummary, setSessionSummary] = useState<CameraSessionSummary | null>(null);

  const detectorRef = useRef(createMediaPipePoseDetector());
  const counterRef = useRef<RepCounter>(createRepCounter(exercise));
  const smoothedRef = useRef<Landmark[] | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const lastProcessedTimeRef = useRef(0);
  const streamRef = useRef<MediaStream | null>(null);

  // Play audio cue
  const playBeep = useCallback((freq = 587.33, duration = 0.12) => {
    if (!audioEnabled || typeof window === 'undefined') return;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch {
      // AudioContext not allowed before user interaction
    }
  }, [audioEnabled]);

  // Camera stream setup & cleanup
  const startCamera = useCallback(async () => {
    setPermissionError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setPermissionError(window.isSecureContext ? 'not_found' : 'insecure');
      return;
    }

    try {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode, width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { max: 30 } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play().catch(() => {});
      }
    } catch (err: unknown) {
      const error = err as { name?: string };
      if (error?.name === 'NotAllowedError' || error?.name === 'PermissionDeniedError') {
        setPermissionError('denied');
      } else if (error?.name === 'NotFoundError') {
        setPermissionError('not_found');
      } else {
        setPermissionError('unknown');
      }
    }
  }, [facingMode]);

  useEffect(() => {
    startCamera();
    detectorRef.current.init().catch(console.error);

    const handleVisibility = () => {
      if (document.visibilityState === 'hidden' && streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      } else if (document.visibilityState === 'visible') {
        startCamera();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      if (streamRef.current) streamRef.current.getTracks().forEach((t) => t.stop());
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      detectorRef.current.dispose();
    };
  }, [startCamera]);

  // Main Detection Loop (throttled ~20fps)
  useEffect(() => {
    let prevReps = 0;

    const loop = (now: number) => {
      animFrameRef.current = requestAnimationFrame(loop);
      if (now - lastProcessedTimeRef.current < 50) return; // ~20fps
      lastProcessedTimeRef.current = now;

      const video = videoRef.current;
      if (!video || video.readyState < 2) return;

      const rawLandmarks = detectorRef.current.detect(video, now);
      if (rawLandmarks) {
        const smoothed = smoothedRef.current
          ? exponentialSmoothing(smoothedRef.current, rawLandmarks, 0.45)
          : rawLandmarks;
        smoothedRef.current = smoothed;
        setLandmarks(smoothed);

        if (!isCalibrating && countdown === null) {
          const res = counterRef.current.processFrame(smoothed, now);
          if (res.reps > prevReps) {
            playBeep(880, 0.15); // High beep on rep complete
            prevReps = res.reps;
          }
          setRepResult(res);
        }
      }
    };

    animFrameRef.current = requestAnimationFrame(loop);
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [isCalibrating, countdown, playBeep]);

  const handleStartTracking = () => {
    setIsCalibrating(false);
    setCountdown(3);
    const interval = setInterval(() => {
      setCountdown((c) => {
        if (c === null || c <= 1) {
          clearInterval(interval);
          playBeep(659.25, 0.2);
          return null;
        }
        playBeep(440, 0.08);
        return c - 1;
      });
    }, 1000);
  };

  const handleFinish = () => {
    const summary = counterRef.current.getSummary();
    setSessionSummary(summary);
    setIsFinished(true);
  };

  if (permissionError) {
    return (
      <CameraPermissionCard
        errorType={permissionError}
        onRetry={startCamera}
        onManualFallback={() => router.push('/missions')}
      />
    );
  }

  return (
    <div className="relative w-full h-[100dvh] bg-black overflow-hidden select-none">
      {/* Video stream */}
      <video
        ref={videoRef}
        playsInline
        muted
        autoPlay
        className={`absolute inset-0 w-full h-full object-cover ${
          facingMode === 'user' ? 'scale-x-[-1]' : ''
        }`}
      />

      {/* Skeleton canvas overlay */}
      <SkeletonCanvas
        landmarks={landmarks}
        width={typeof window !== 'undefined' ? window.innerWidth : 640}
        height={typeof window !== 'undefined' ? window.innerHeight : 480}
        isMirrored={facingMode === 'user'}
      />

      {/* HUD: Top Bar */}
      <div className="absolute top-0 inset-x-0 z-20 flex items-center justify-between p-4 bg-gradient-to-b from-black/80 to-transparent">
        <button
          onClick={() => router.push('/missions')}
          className="w-11 h-11 flex items-center justify-center rounded-xl bg-slate-900/60 border border-slate-700/60 text-slate-200"
          aria-label="Back to missions"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        <div className="text-center">
          <div className="text-xs uppercase tracking-widest text-cyan-400 font-bold">
            {exerciseName}
          </div>
          <div className="text-[10px] uppercase text-slate-400 tracking-wider">
            Optical Sensor
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setFacingMode((m) => (m === 'user' ? 'environment' : 'user'))}
            className="w-11 h-11 flex items-center justify-center rounded-xl bg-slate-900/60 border border-slate-700/60 text-slate-200"
            aria-label="Flip camera"
          >
            <SwitchCamera className="w-5 h-5" />
          </button>
          <button
            onClick={() => setAudioEnabled((a) => !a)}
            className="w-11 h-11 flex items-center justify-center rounded-xl bg-slate-900/60 border border-slate-700/60 text-slate-200"
            aria-label={audioEnabled ? 'Mute' : 'Unmute'}
          >
            {audioEnabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Setup / Calibration Overlay */}
      {isCalibrating && (
        <SetupGuidance
          exercise={exercise}
          isReady={landmarks !== null && landmarks.length > 0}
          onStart={handleStartTracking}
        />
      )}

      {/* 3-2-1 Countdown */}
      {countdown !== null && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/60 backdrop-blur-sm pointer-events-none">
          <div className="text-8xl font-black text-cyan-400 animate-ping">
            {countdown}
          </div>
        </div>
      )}

      {/* Active Workout HUD */}
      {!isCalibrating && countdown === null && (
        <>
          {/* Main Rep Display */}
          <div className="absolute inset-x-0 top-24 z-20 flex flex-col items-center pointer-events-none">
            <div className="text-7xl font-black text-cyan-400 tracking-tight drop-shadow-[0_0_16px_rgba(0,242,255,0.4)]">
              {repResult.reps}
            </div>
            <div className="mt-1 px-3 py-1 bg-black/60 backdrop-blur-md border border-cyan-500/40 rounded-full text-xs font-bold uppercase tracking-widest text-cyan-300">
              Phase: {repResult.currentPhase}
            </div>
          </div>

          {/* Form Feedback Cue */}
          {repResult.feedbackMessage && (
            <div className="absolute inset-x-4 bottom-24 z-20 flex justify-center pointer-events-none">
              <div className="px-4 py-2 bg-slate-900/90 border border-slate-700 rounded-full text-xs font-semibold text-slate-200 shadow-lg text-center backdrop-blur-md">
                {repResult.feedbackMessage}
              </div>
            </div>
          )}

          {/* Bottom Bar: Stop / Finish */}
          <div className="absolute bottom-6 inset-x-4 z-20 flex justify-center">
            <button
              onClick={handleFinish}
              className="flex items-center justify-center gap-2 w-full max-w-sm min-h-[52px] px-6 py-3.5 bg-gradient-to-r from-rose-600 to-red-700 hover:from-rose-500 hover:to-red-600 text-white font-bold rounded-xl shadow-lg shadow-rose-950/40 uppercase tracking-wider text-sm transition-all"
            >
              <StopCircle className="w-5 h-5" />
              Finish Set
            </button>
          </div>
        </>
      )}

      {/* Finish Summary Modal */}
      {isFinished && sessionSummary && (
        <FinishCameraSummaryModal
          isOpen={isFinished}
          onClose={() => setIsFinished(false)}
          summary={sessionSummary}
          exerciseName={exerciseName}
          onSave={(finalReps, avgConfidence, formFlags) => {
            onSaveSet(finalReps, avgConfidence, formFlags);
            router.push('/missions');
          }}
        />
      )}
    </div>
  );
};
