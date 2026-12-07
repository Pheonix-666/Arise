'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  SupportedExercise,
  Landmark,
  RepCountResult,
  CameraSessionSummary,
} from '../domain/types';
import { exponentialSmoothing, isExerciseBodyReady } from '../domain/geometry';
import { createRepCounter, RepCounter } from '../domain/repCounter';
import { createMediaPipePoseDetector } from '../data/mediaPipePoseDetector';
import { SkeletonCanvas } from './SkeletonCanvas';
import { SetupGuidance } from './SetupGuidance';
import { CameraPermissionCard } from './CameraPermissionCard';
import { FinishCameraSummaryModal } from './FinishCameraSummaryModal';
import {
  ArrowLeft,
  Volume2,
  VolumeX,
  SwitchCamera,
  StopCircle,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import './camera.css';

interface CameraViewProps {
  exercise: SupportedExercise;
  exerciseName?: string;
  backHref?: string;
  customCounter?: RepCounter;
  allowExerciseSwitch?: boolean;
  initialAudioEnabled?: boolean;
  onAudioToggle?: (enabled: boolean) => void;
  onExerciseChange?: (exercise: SupportedExercise) => void;
  onSaveSet: (
    reps: number,
    avgConfidence: number,
    formFlags: string[],
    wasAdjusted?: boolean
  ) => void | Promise<void>;
}

const INITIAL_RESULT: RepCountResult = {
  reps: 0,
  partialReps: 0,
  currentPhase: 'up',
  currentAngle: 180,
  formFlags: [],
  avgConfidence: 0,
  lastRepDurationMs: 0,
  isUnverified: false,
};

function formatTimer(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

export const CameraView: React.FC<CameraViewProps> = ({
  exercise: initialExercise,
  exerciseName,
  backHref = '/missions',
  customCounter,
  allowExerciseSwitch = false,
  initialAudioEnabled = true,
  onAudioToggle,
  onExerciseChange,
  onSaveSet,
}) => {
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement>(null);

  const [exercise, setExercise] = useState<SupportedExercise>(initialExercise);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const [audioEnabled, setAudioEnabled] = useState(initialAudioEnabled);
  const [permissionError, setPermissionError] = useState<
    'denied' | 'not_found' | 'insecure' | 'unknown' | null
  >(null);

  const [isModelReady, setIsModelReady] = useState(false);
  const [isCalibrating, setIsCalibrating] = useState(true);
  const [isPaused, setIsPaused] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [viewport, setViewport] = useState({ width: 390, height: 844 });
  const [videoDims, setVideoDims] = useState({ width: 640, height: 480 });

  const [landmarks, setLandmarks] = useState<Landmark[] | null>(null);
  const [repResult, setRepResult] = useState<RepCountResult>(INITIAL_RESULT);

  const [isFinished, setIsFinished] = useState(false);
  const [sessionSummary, setSessionSummary] = useState<CameraSessionSummary | null>(null);

  const detectorRef = useRef(createMediaPipePoseDetector());
  const counterRef = useRef<RepCounter>(customCounter ?? createRepCounter(initialExercise));
  const smoothedRef = useRef<Landmark[] | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const lastProcessedTimeRef = useRef(0);
  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const handleSelectExercise = (nextEx: SupportedExercise) => {
    setExercise(nextEx);
    counterRef.current = customCounter ?? createRepCounter(nextEx);
    setRepResult(INITIAL_RESULT);
    onExerciseChange?.(nextEx);
  };

  // Keep viewport size accurate on rotation/resize
  useEffect(() => {
    const syncSize = () => {
      setViewport({ width: window.innerWidth, height: window.innerHeight });
    };
    syncSize();
    window.addEventListener('resize', syncSize);
    return () => window.removeEventListener('resize', syncSize);
  }, []);

  // Reusable AudioContext beep (avoids browser max-AudioContext exhaustion)
  const playBeep = useCallback(
    (freq = 587.33, duration = 0.12) => {
      if (!audioEnabled || typeof window === 'undefined') return;
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!audioCtxRef.current || audioCtxRef.current.state === 'closed') {
          audioCtxRef.current = new AudioCtx();
        }
        const ctx = audioCtxRef.current;
        if (ctx.state === 'suspended') {
          ctx.resume().catch(() => {});
        }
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
        // AudioContext blocked before gesture
      }
    },
    [audioEnabled]
  );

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
        video: {
          facingMode,
          width: { ideal: 640 },
          height: { ideal: 480 },
          frameRate: { max: 30 },
        },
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
    let active = true;
    startCamera();
    detectorRef.current
      .init()
      .then(() => {
        if (active) setIsModelReady(true);
      })
      .catch(console.error);

    const handleVisibility = () => {
      if (document.visibilityState === 'hidden' && streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      } else if (document.visibilityState === 'visible') {
        startCamera();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      active = false;
      document.removeEventListener('visibilitychange', handleVisibility);
      if (streamRef.current) streamRef.current.getTracks().forEach((t) => t.stop());
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        audioCtxRef.current.close().catch(() => {});
      }
      detectorRef.current.dispose();
    };
  }, [startCamera]);

  // Active tracking timer
  useEffect(() => {
    if (isCalibrating || countdown !== null || isPaused || isFinished) return;
    const id = setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(id);
  }, [isCalibrating, countdown, isPaused, isFinished]);

  // Main Detection Loop (~15fps)
  useEffect(() => {
    let prevReps = repResult.reps;

    const loop = (now: number) => {
      animFrameRef.current = requestAnimationFrame(loop);
      if (now - lastProcessedTimeRef.current < 66) return;
      lastProcessedTimeRef.current = now;

      const video = videoRef.current;
      if (!video || video.readyState < 2) return;

      if (video.videoWidth > 0 && video.videoHeight > 0) {
        if (videoDims.width !== video.videoWidth || videoDims.height !== video.videoHeight) {
          setVideoDims({ width: video.videoWidth, height: video.videoHeight });
        }
      }

      const rawLandmarks = detectorRef.current.detect(video, now);
      if (rawLandmarks) {
        const smoothed = smoothedRef.current
          ? exponentialSmoothing(smoothedRef.current, rawLandmarks, 0.45)
          : rawLandmarks;
        smoothedRef.current = smoothed;
        setLandmarks(smoothed);

        if (!isCalibrating && countdown === null && !isPaused) {
          const res = counterRef.current.processFrame(smoothed, now);
          if (res.reps > prevReps) {
            playBeep(880, 0.14);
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
  }, [isCalibrating, countdown, isPaused, playBeep, repResult.reps, videoDims.width, videoDims.height]);

  const handleStartTracking = () => {
    setIsCalibrating(false);
    setIsPaused(false);
    setElapsedSeconds(0);
    counterRef.current.reset();
    setRepResult(INITIAL_RESULT);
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

  const handleResetSet = () => {
    counterRef.current.reset();
    setRepResult(INITIAL_RESULT);
    setElapsedSeconds(0);
  };

  const handleFinish = () => {
    const summary = counterRef.current.getSummary(Math.max(1, elapsedSeconds));
    setSessionSummary(summary);
    setIsFinished(true);
  };

  const handleToggleAudio = () => {
    const next = !audioEnabled;
    setAudioEnabled(next);
    onAudioToggle?.(next);
  };

  const displayTitle =
    exerciseName ??
    (exercise === 'push_up' ? 'Push-Ups' : exercise === 'squat' ? 'Squats' : 'Sit-Ups');

  const bodyReady = customCounter
    ? landmarks !== null && landmarks.length > 0
    : isExerciseBodyReady(landmarks, exercise, 0.55);

  if (permissionError) {
    return (
      <CameraPermissionCard
        errorType={permissionError}
        onRetry={startCamera}
        onManualFallback={() => router.push(backHref)}
      />
    );
  }

  return (
    <div className="cam-shell">
      {/* Live Camera Feed */}
      <video
        ref={videoRef}
        playsInline
        muted
        autoPlay
        className={`cam-video ${facingMode === 'user' ? 'is-mirrored' : ''}`}
      />

      {/* Accurate Aspect-Matched Skeleton Overlay */}
      <SkeletonCanvas
        landmarks={landmarks}
        width={viewport.width}
        height={viewport.height}
        videoWidth={videoDims.width}
        videoHeight={videoDims.height}
        isMirrored={facingMode === 'user'}
        exercise={customCounter ? undefined : exercise}
        isDepthReached={repResult.currentPhase === 'bottom'}
      />

      {/* Top Bar */}
      <div className="cam-topbar">
        <button
          type="button"
          onClick={() => router.push(backHref)}
          className="cam-icon-btn"
          aria-label="Back"
        >
          <ArrowLeft size={18} />
        </button>

        <div className="cam-top-title-box">
          <div className="cam-top-title">{displayTitle}</div>
          <div className="cam-top-sub">On-device sensor</div>
        </div>

        <div className="cam-top-actions">
          <button
            type="button"
            onClick={() => setFacingMode((m) => (m === 'user' ? 'environment' : 'user'))}
            className="cam-icon-btn"
            aria-label="Flip camera"
          >
            <SwitchCamera size={18} />
          </button>
          <button
            type="button"
            onClick={handleToggleAudio}
            className="cam-icon-btn"
            aria-label={audioEnabled ? 'Mute audio cues' : 'Unmute audio cues'}
          >
            {audioEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
          </button>
        </div>
      </div>

      {/* Setup / Calibration Screen */}
      {isCalibrating && (
        <SetupGuidance
          exercise={exercise}
          exerciseName={displayTitle}
          isReady={bodyReady}
          isModelReady={isModelReady}
          allowExerciseSwitch={allowExerciseSwitch}
          onSelectExercise={handleSelectExercise}
          onStart={handleStartTracking}
          onManualFallback={() => router.push(backHref)}
        />
      )}

      {/* 3-2-1 Countdown */}
      {countdown !== null && (
        <div className="cam-countdown-overlay">
          <div className="cam-countdown-num">{countdown}</div>
          <div className="cam-countdown-label">Get into starting position</div>
        </div>
      )}

      {/* Active Workout HUD */}
      {!isCalibrating && countdown === null && (
        <>
          <div className="cam-hud-top">
            <div className="cam-rep-count">{repResult.reps}</div>
            <div className="cam-hud-pills">
              <span className={`cam-hud-pill ${isPaused ? 'is-paused' : 'is-accent'}`}>
                {isPaused ? 'Paused' : `Phase: ${repResult.currentPhase}`}
              </span>
              <span className="cam-hud-pill">{formatTimer(elapsedSeconds)}</span>
              {repResult.partialReps > 0 && (
                <span className="cam-hud-pill">Partials: {repResult.partialReps}</span>
              )}
              {repResult.currentAngle > 0 && (
                <span className="cam-hud-pill">{repResult.currentAngle}°</span>
              )}
            </div>
          </div>

          {repResult.feedbackMessage && (
            <div className="cam-feedback-wrap">
              <div className="cam-feedback-chip">{repResult.feedbackMessage}</div>
            </div>
          )}

          <div className="cam-bottom-controls">
            <button
              type="button"
              onClick={() => setIsPaused((p) => !p)}
              className="cam-ctrl-btn"
              aria-label={isPaused ? 'Resume tracking' : 'Pause tracking'}
            >
              {isPaused ? <Play size={18} /> : <Pause size={18} />}
            </button>

            <button
              type="button"
              onClick={handleResetSet}
              className="cam-ctrl-btn"
              aria-label="Reset rep counter"
            >
              <RotateCcw size={18} />
            </button>

            <button type="button" onClick={handleFinish} className="cam-ctrl-finish">
              <StopCircle size={18} />
              <span>Finish Set</span>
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
          exerciseName={displayTitle}
          onSave={async (finalReps, avgConfidence, formFlags, wasAdjusted) => {
            await onSaveSet(finalReps, avgConfidence, formFlags, wasAdjusted);
            router.push(backHref);
          }}
        />
      )}
    </div>
  );
};
