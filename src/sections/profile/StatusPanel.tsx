'use client';

import React from 'react';
import { useStore } from '@/store/useStore';
import { RANK_THRESHOLDS } from '@/types';
import { ShowcaseGallery } from '@/features/showcase';
import { Sparkles, Flame, Shield, Swords, Zap } from 'lucide-react';

export default function StatusPanel() {
  const { user, fitnessProfile } = useStore();
  const currentRank = RANK_THRESHOLDS.find((r) => r.rank === user.rank) || RANK_THRESHOLDS[0];
  const jobTitle = user.level >= 50 ? 'SHADOW MONARCH' : 'NONE';

  return (
    <div style={{ width: '100%' }}>
      {/* Solo Leveling Status Window Card */}
      <div className="cyber-panel cyber-panel-corner stats-box">
        {/* Status Header */}
        <div className="stats-header" style={{ paddingBottom: '10px', borderBottom: '1px solid var(--border-dim)' }}>
          <span style={{ color: 'var(--cyan-primary)', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '6px', fontFamily: 'var(--font-mono)', fontSize: '0.8rem' }}>
            <Sparkles size={14} /> [ STATUS WINDOW ]
          </span>
          <span style={{ color: currentRank.color, fontFamily: 'var(--font-mono)', fontSize: '0.72rem', fontWeight: 800 }}>
            {user.rank}-RANK HUNTER
          </span>
        </div>

        {/* Hunter Identity Matrix */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', padding: '10px 0', borderBottom: '1px solid var(--border-dim)', fontFamily: 'var(--font-mono)', fontSize: '0.75rem' }}>
          <div>
            <span style={{ color: 'var(--text-muted)' }}>NAME: </span>
            <span style={{ color: '#fff', fontWeight: 700 }}>{user.displayName}</span>
          </div>
          <div>
            <span style={{ color: 'var(--text-muted)' }}>JOB: </span>
            <span style={{ color: user.level >= 50 ? 'var(--purple-secondary)' : '#fff', fontWeight: 700 }}>{jobTitle}</span>
          </div>
          <div>
            <span style={{ color: 'var(--text-muted)' }}>LEVEL: </span>
            <span style={{ color: 'var(--cyan-primary)', fontWeight: 800 }}>{user.level}</span>
          </div>
          <div>
            <span style={{ color: 'var(--text-muted)' }}>TITLE: </span>
            <span style={{ color: currentRank.color, fontWeight: 700 }}>{currentRank.label.toUpperCase()}</span>
          </div>
        </div>

        {/* Combat Vitals (HP / MP / Fatigue) */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px', padding: '10px 0 14px 0', borderBottom: '1px solid var(--border-dim)', fontFamily: 'var(--font-mono)', textAlign: 'center' }}>
          <div style={{ padding: '6px 4px', background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.25)', borderRadius: '4px' }}>
            <span style={{ fontSize: '0.62rem', color: '#f87171', display: 'block', fontWeight: 700 }}>HP</span>
            <span style={{ fontSize: '0.82rem', fontWeight: 800, color: '#fff' }}>100 / 100</span>
          </div>
          <div style={{ padding: '6px 4px', background: 'rgba(0, 242, 255, 0.1)', border: '1px solid rgba(0, 242, 255, 0.25)', borderRadius: '4px' }}>
            <span style={{ fontSize: '0.62rem', color: 'var(--cyan-primary)', display: 'block', fontWeight: 700 }}>MP</span>
            <span style={{ fontSize: '0.82rem', fontWeight: 800, color: '#fff' }}>100 / 100</span>
          </div>
          <div style={{ padding: '6px 4px', background: 'rgba(139, 92, 246, 0.1)', border: '1px solid rgba(139, 92, 246, 0.25)', borderRadius: '4px' }}>
            <span style={{ fontSize: '0.62rem', color: 'var(--purple-secondary)', display: 'block', fontWeight: 700 }}>FATIGUE</span>
            <span style={{ fontSize: '0.82rem', fontWeight: 800, color: '#fff' }}>0</span>
          </div>
        </div>

        {/* Attributes Header */}
        <div style={{ padding: '12px 0 6px 0', fontFamily: 'var(--font-mono)', fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 800, letterSpacing: '0.5px' }}>
          [ ATTRIBUTES ]
        </div>

        {/* STR */}
        <div className="stat-row">
          <div className="stat-row-label">
            <span style={{ color: '#f87171', fontWeight: 700 }}>STRENGTH (STR)</span>
            <span style={{ color: '#fff', fontWeight: 800 }}>{fitnessProfile.stats.STR}</span>
          </div>
          <div className="stat-bar-track">
            <div
              className="stat-bar-fill"
              style={{
                width: `${Math.min(100, (fitnessProfile.statXpProgress.STR / 500) * 100)}%`,
                backgroundColor: '#ef4444',
              }}
            />
          </div>
          <div className="stat-row-sub">
            <span style={{ color: 'var(--text-muted)' }}>PROGRESS</span>
            <span>{fitnessProfile.statXpProgress.STR} / 500 XP</span>
          </div>
        </div>

        {/* VIT */}
        <div className="stat-row">
          <div className="stat-row-label">
            <span style={{ color: '#34d399', fontWeight: 700 }}>VITALITY (VIT)</span>
            <span style={{ color: '#fff', fontWeight: 800 }}>{fitnessProfile.stats.VIT}</span>
          </div>
          <div className="stat-bar-track">
            <div
              className="stat-bar-fill"
              style={{
                width: `${Math.min(100, (fitnessProfile.statXpProgress.VIT / 500) * 100)}%`,
                backgroundColor: '#10b981',
              }}
            />
          </div>
          <div className="stat-row-sub">
            <span style={{ color: 'var(--text-muted)' }}>PROGRESS</span>
            <span>{fitnessProfile.statXpProgress.VIT} / 500 XP</span>
          </div>
        </div>

        {/* AGI */}
        <div className="stat-row">
          <div className="stat-row-label">
            <span style={{ color: '#fbbf24', fontWeight: 700 }}>AGILITY (AGI)</span>
            <span style={{ color: '#fff', fontWeight: 800 }}>{fitnessProfile.stats.AGI}</span>
          </div>
          <div className="stat-bar-track">
            <div
              className="stat-bar-fill"
              style={{
                width: `${Math.min(100, (fitnessProfile.statXpProgress.AGI / 500) * 100)}%`,
                backgroundColor: '#f59e0b',
              }}
            />
          </div>
          <div className="stat-row-sub">
            <span style={{ color: 'var(--text-muted)' }}>PROGRESS</span>
            <span>{fitnessProfile.statXpProgress.AGI} / 500 XP</span>
          </div>
        </div>

        {/* SENSE */}
        <div className="stat-row">
          <div className="stat-row-label">
            <span style={{ color: '#c084fc', fontWeight: 700 }}>PERCEPTION (SENSE)</span>
            <span style={{ color: '#fff', fontWeight: 800 }}>{fitnessProfile.stats.SENSE}</span>
          </div>
          <div className="stat-bar-track">
            <div
              className="stat-bar-fill"
              style={{
                width: `${Math.min(100, (fitnessProfile.statXpProgress.SENSE / 500) * 100)}%`,
                backgroundColor: '#8b5cf6',
              }}
            />
          </div>
          <div className="stat-row-sub">
            <span style={{ color: 'var(--text-muted)' }}>PROGRESS</span>
            <span>{fitnessProfile.statXpProgress.SENSE} / 500 XP</span>
          </div>
        </div>

        {/* Quick Metrics */}
        <div className="quick-stats-row" style={{ marginTop: '16px' }}>
          <div className="quick-stat-item">
            <span className="qs-label">STREAK</span>
            <span className="qs-val" style={{ color: '#fb923c', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
              <Flame size={14} /> {fitnessProfile.currentStreak}D
            </span>
          </div>

          <div className="quick-stat-item">
            <span className="qs-label">RAIDS</span>
            <span className="qs-val" style={{ color: 'var(--cyan-primary)' }}>
              {fitnessProfile.totalSessionsLogged}
            </span>
          </div>

          <div className="quick-stat-item">
            <span className="qs-label">TOTAL EXP</span>
            <span className="qs-val">
              {Math.floor(fitnessProfile.lifetimeFitnessXp)}
            </span>
          </div>
        </div>
      </div>

      {/* Hunter Showcase Gallery */}
      <ShowcaseGallery />
    </div>
  );
}
