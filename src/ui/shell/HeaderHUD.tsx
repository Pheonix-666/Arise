'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { useStore } from '@/store/useStore';
import { RANK_THRESHOLDS } from '@/types';
import { xpForLevel } from '@/utils/xpEngine';
import { Volume2, VolumeX } from 'lucide-react';

export default function HeaderHUD() {
  const pathname = usePathname();
  const { user, soundEnabled, toggleSound } = useStore();

  // Hide on full-screen active workout and camera tracking
  if (pathname === '/missions/raid' || pathname.startsWith('/missions/camera')) {
    return null;
  }

  const currentRankInfo = RANK_THRESHOLDS.find((r) => r.rank === user.rank) || RANK_THRESHOLDS[0];
  const nextRankInfo = RANK_THRESHOLDS.find((r) => r.minLevel > user.level);

  const maxLevelXp = xpForLevel(user.level);
  const xpPercent = Math.min(100, Math.floor((user.xp / maxLevelXp) * 100));

  return (
    <header className="mobile-hud">
      <div className="hud-top-row">
        <div className="hud-identity">
          <div className={`mobile-rank-crest rank-${user.rank}`}>
            <span className="mobile-rank-letter">{user.rank}</span>
          </div>

          <div className="hud-identity-meta">
            <div className="hud-name-row">
              <span className="hud-display-name">
                {user.displayName}
              </span>
              <span className="mobile-level-tag tabular-nums">
                Lv. {user.level}
              </span>
            </div>
            <div className="hud-rank-subtitle">
              <span style={{ color: currentRankInfo.color, fontWeight: 500 }}>
                {currentRankInfo.label}
              </span>
              {nextRankInfo && (
                <span className="tabular-nums" style={{ color: '#64748b', marginLeft: 6 }}>
                  · Next Lv.{nextRankInfo.minLevel}
                </span>
              )}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={toggleSound}
          className="hud-sfx-btn"
          title={soundEnabled ? 'Mute Audio' : 'Unmute Audio'}
          aria-label={soundEnabled ? 'Mute sound effects' : 'Unmute sound effects'}
        >
          {soundEnabled ? (
            <Volume2 size={16} strokeWidth={1.6} style={{ color: 'var(--cyan-primary)' }} />
          ) : (
            <VolumeX size={16} strokeWidth={1.6} />
          )}
          <span style={{ fontSize: 11, fontFamily: 'var(--font-mono)' }}>
            {soundEnabled ? 'SFX' : 'Mute'}
          </span>
        </button>
      </div>

      {/* EXP Progress Gauge */}
      <div className="mobile-exp-box">
        <div className="mobile-exp-labels tabular-nums">
          <span style={{ color: 'var(--text-dim)' }}>Experience</span>
          <span style={{ color: '#e2e8f0', fontWeight: 500 }}>
            {user.xp} / {maxLevelXp} ({xpPercent}%)
          </span>
        </div>
        <div className="mobile-exp-track">
          <div className="mobile-exp-fill" style={{ width: `${xpPercent}%` }} />
        </div>
      </div>
    </header>
  );
}
