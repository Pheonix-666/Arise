'use client';

import React, { useState, useEffect } from 'react';
import BottomSheet from '@/shared/ui/BottomSheet';
import { CameraSessionSummary, FormFlag } from '../domain/types';
import { Plus, Minus, AlertTriangle, ShieldCheck } from 'lucide-react';

interface FinishCameraSummaryModalProps {
  isOpen: boolean;
  onClose: () => void;
  summary: CameraSessionSummary;
  onSave: (finalReps: number, avgConfidence: number, formFlags: string[], wasAdjusted: boolean) => void;
  exerciseName?: string;
}

const FORM_FLAG_LABELS: Record<FormFlag, string> = {
  likely_hip_sag: 'Likely hip sag (brace core and glutes)',
  likely_hip_pike: 'Likely hip pike (keep torso in straight line)',
  likely_insufficient_depth: 'Likely incomplete depth (reach full bottom range)',
  likely_knee_cave: 'Likely knee valgus (drive knees outward)',
  likely_incomplete_range: 'Likely partial extension (reach top lockout)',
};

export const FinishCameraSummaryModal: React.FC<FinishCameraSummaryModalProps> = ({
  isOpen,
  onClose,
  summary,
  onSave,
  exerciseName = 'Exercise',
}) => {
  const [reps, setReps] = useState<number>(summary.countedReps);

  useEffect(() => {
    setReps(summary.countedReps);
  }, [summary]);

  const activeFlags = (Object.keys(summary.flagsHistogram) as FormFlag[]).filter(
    (f) => summary.flagsHistogram[f] > 0
  );

  const confidencePct = Math.round(summary.avgConfidence * 100);
  const wasAdjusted = reps !== summary.countedReps;

  const handleSave = () => {
    onSave(reps, summary.avgConfidence, activeFlags, wasAdjusted);
    onClose();
  };

  return (
    <BottomSheet isOpen={isOpen} onClose={onClose} title="Optical Scan Complete">
      <div className="cam-summary-body">
        <div className="cam-summary-head">
          <div className="cam-summary-ex">{exerciseName}</div>
          <p className="cam-summary-note">
            Estimated on-device by computer vision · Video never leaves your device
          </p>
        </div>

        {/* Rep Adjustment Control */}
        <div className="cam-rep-adjuster">
          <button
            type="button"
            onClick={() => setReps((r) => Math.max(0, r - 1))}
            className="cam-adj-btn"
            aria-label="Decrease reps"
          >
            <Minus size={18} />
          </button>

          <div className="cam-adj-center">
            <div className="cam-adj-value">{reps}</div>
            <div className="cam-adj-label">
              {wasAdjusted ? 'Adjusted reps (manual)' : 'Estimated reps'}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setReps((r) => r + 1)}
            className="cam-adj-btn"
            aria-label="Increase reps"
          >
            <Plus size={18} />
          </button>
        </div>

        {/* Metrics Grid */}
        <div className="cam-summary-grid">
          <div className="cam-summary-stat">
            <div className="cam-summary-stat-val">{summary.partialReps}</div>
            <div className="cam-summary-stat-lbl">Partials</div>
          </div>
          <div className="cam-summary-stat">
            <div className="cam-summary-stat-val">{confidencePct}%</div>
            <div className="cam-summary-stat-lbl">Visibility</div>
          </div>
          <div className="cam-summary-stat">
            <div className="cam-summary-stat-val">{summary.durationSeconds}s</div>
            <div className="cam-summary-stat-lbl">Duration</div>
          </div>
        </div>

        {/* Anti-Farm Warning */}
        {summary.isUnverified && (
          <div className="cam-warn-box">
            <div className="cam-warn-title">
              <AlertTriangle size={16} />
              <span>Unverified cadence detected</span>
            </div>
            <div>
              Rep cadence exceeded plausible thresholds and was flagged as unverified.
            </div>
          </div>
        )}

        {/* Form Observations */}
        {activeFlags.length > 0 && (
          <div className="cam-warn-box">
            <div className="cam-warn-title">
              <AlertTriangle size={16} />
              <span>Form observations</span>
            </div>
            <ul className="cam-warn-list">
              {activeFlags.map((flag) => (
                <li key={flag}>{FORM_FLAG_LABELS[flag] ?? flag}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Action Buttons */}
        <div className="cam-summary-actions">
          <button type="button" onClick={handleSave} className="cam-save-btn">
            <ShieldCheck size={16} />
            <span>
              {wasAdjusted || summary.isUnverified
                ? 'Log adjusted set (0.6x XP)'
                : 'Log verified set (1.0x XP)'}
            </span>
          </button>
          <button type="button" onClick={onClose} className="cam-btn-text">
            Resume / Discard
          </button>
        </div>
      </div>
    </BottomSheet>
  );
};
