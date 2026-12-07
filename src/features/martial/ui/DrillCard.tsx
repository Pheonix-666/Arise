'use client';

import React from 'react';
import { Drill } from '../domain/types';
import { Camera, Timer, Lock, Play } from 'lucide-react';

interface DrillCardProps {
  drill: Drill;
  userLevel: number;
  completedCount?: number;
  onEngage: (drill: Drill) => void;
}

export const DrillCard: React.FC<DrillCardProps> = ({
  drill,
  userLevel,
  completedCount = 0,
  onEngage,
}) => {
  const isLocked = userLevel < drill.level;

  return (
    <div className={`ma-drill-card ${isLocked ? 'is-locked' : ''}`}>
      <div className="ma-drill-head">
        <div>
          <div className="ma-drill-pills">
            <span className="ma-pill-lvl">L{drill.level}</span>
            <span className={`ma-pill-mode ${drill.type === 'camera' ? 'is-camera' : 'is-guided'}`}>
              {drill.type === 'camera' ? <Camera size={11} /> : <Timer size={11} />}
              <span>{drill.type === 'camera' ? 'Optical (1.0x XP)' : 'Guided (0.6x XP)'}</span>
            </span>
            {completedCount > 0 && (
              <span className="ma-pill-mode is-guided">Done ×{completedCount}</span>
            )}
          </div>
          <h4 className="ma-drill-name">{drill.name}</h4>
        </div>

        <div className="ma-drill-xp">+{drill.baseXp} XP</div>
      </div>

      <p className="ma-drill-desc">{drill.description}</p>

      <div className="ma-drill-footer">
        <div className="ma-drill-target">
          Target: {drill.targetCount} {drill.type === 'guided' && drill.targetCount > 50 ? 'sec' : 'reps'} × {drill.rounds} rnds
        </div>

        {isLocked ? (
          <button type="button" disabled className="ma-locked-btn">
            <Lock size={13} />
            <span>Unlocks L{drill.level}</span>
          </button>
        ) : (
          <button type="button" onClick={() => onEngage(drill)} className="ma-engage-btn">
            <Play size={13} fill="currentColor" />
            <span>Engage</span>
          </button>
        )}
      </div>
    </div>
  );
};
