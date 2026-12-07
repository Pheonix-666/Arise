'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useStore } from '@/store/useStore';
import { RANK_THRESHOLDS } from '@/types';
import { RecapModal, ShowcaseGallery } from '@/features/showcase';
import { buildRecapSummary } from '@/features/showcase/contracts';
import { HunterProfileModal } from '@/features/arena';
import {
  Sparkles,
  Flame,
  Swords,
  Zap,
  Edit3,
  AlertTriangle,
  Trash2,
  BarChart2,
  CheckCircle2,
  Crown,
  Trophy,
} from 'lucide-react';

export default function StatusPanel() {
  const { user, fitnessProfile, sessions, quests, personalRecords, setUser, resetToDefaults } = useStore();
  const martialSessions = useStore((s) => s.martial.martialSessions);
  const setHunterProfile = useStore((s) => s.social.setHunterProfile);
  const hunterProfile = useStore((s) => s.social.hunterProfile);

  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isRecapOpen, setIsRecapOpen] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  const monthlyRecap = useMemo(
    () =>
      buildRecapSummary({
        period: 'month',
        sessions,
        quests,
        martialSessions,
        user,
        fitnessProfile,
      }),
    [sessions, quests, martialSessions, user, fitnessProfile]
  );

  const topRecords = useMemo(() => Object.values(personalRecords).slice(0, 4), [personalRecords]);
  const shadows = fitnessProfile.shadowRoster || [];
  const isPublicProfile = hunterProfile?.isPublic ?? true;

  const currentRank = RANK_THRESHOLDS.find((r) => r.rank === user.rank) || RANK_THRESHOLDS[0];
  const jobTitle = user.level >= 50 ? 'SHADOW MONARCH' : 'NONE';

  const handleSaveHunterName = (newName: string) => {
    setUser({ ...user, displayName: newName });
    setHunterProfile({
      ...hunterProfile,
      id: user.uid,
      hunterName: newName,
      level: user.level,
      rank: user.rank,
      totalXp: user.xp,
    });
  };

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
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <div>
              <span style={{ color: 'var(--text-muted)' }}>NAME: </span>
              <span style={{ color: '#fff', fontWeight: 700 }}>{user.displayName}</span>
            </div>
            <button
              type="button"
              onClick={() => setIsEditModalOpen(true)}
              className="text-[var(--cyan-primary)] hover:text-white p-1"
              title="Edit Hunter Codename"
              aria-label="Edit Hunter Codename"
            >
              <Edit3 size={13} />
            </button>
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
          <div style={{ gridColumn: '1 / -1', display: 'flex', flexDirection: 'column', gap: 4, paddingTop: 4 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
              <span style={{ color: '#00f2ff', fontWeight: 700 }}>
                {hunterProfile?.specialty || 'Hybrid Athlete · Calisthenics & Combat'}
              </span>
              <span
                style={{
                  fontSize: '0.65rem',
                  padding: '2px 7px',
                  borderRadius: 9999,
                  background: isPublicProfile ? 'rgba(52, 211, 153, 0.14)' : 'rgba(148, 163, 184, 0.14)',
                  color: isPublicProfile ? '#34d399' : '#94a3b8',
                  border: `1px solid ${isPublicProfile ? 'rgba(52, 211, 153, 0.4)' : 'rgba(148, 163, 184, 0.3)'}`,
                }}
              >
                {isPublicProfile ? 'PUBLIC HUNTER CARD' : 'PRIVATE'}
              </span>
            </div>
            <div style={{ color: 'var(--text-dim)', fontSize: '0.7rem', lineHeight: 1.4 }}>
              {hunterProfile?.bio || 'Real-world discipline, tracked & verified.'}
            </div>
          </div>
        </div>

        {/* Combat Vitals Row */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px', padding: '10px 0 14px 0', borderBottom: '1px solid var(--border-dim)', fontFamily: 'var(--font-mono)', textAlign: 'center' }}>
          <div style={{ padding: '6px 4px', background: 'rgba(0, 242, 255, 0.08)', border: '1px solid rgba(0, 242, 255, 0.25)', borderRadius: '4px' }}>
            <span style={{ fontSize: '0.62rem', color: 'var(--cyan-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '3px', fontWeight: 700 }}>
              <Swords size={11} /> RAIDS
            </span>
            <span style={{ fontSize: '0.88rem', fontWeight: 800, color: '#fff' }}>
              {fitnessProfile.totalSessionsLogged}
            </span>
          </div>

          <div style={{ padding: '6px 4px', background: 'rgba(251, 146, 60, 0.08)', border: '1px solid rgba(251, 146, 60, 0.25)', borderRadius: '4px' }}>
            <span style={{ fontSize: '0.62rem', color: '#fb923c', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '3px', fontWeight: 700 }}>
              <Flame size={11} /> STREAK
            </span>
            <span style={{ fontSize: '0.88rem', fontWeight: 800, color: '#fff' }}>
              {fitnessProfile.currentStreak}D
            </span>
          </div>

          <div style={{ padding: '6px 4px', background: 'rgba(139, 92, 246, 0.08)', border: '1px solid rgba(139, 92, 246, 0.25)', borderRadius: '4px' }}>
            <span style={{ fontSize: '0.62rem', color: 'var(--purple-secondary)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '3px', fontWeight: 700 }}>
              <Zap size={11} /> FITNESS EXP
            </span>
            <span style={{ fontSize: '0.88rem', fontWeight: 800, color: '#fff' }}>
              {Math.floor(fitnessProfile.lifetimeFitnessXp)}
            </span>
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
      </div>

      {/* Proof of Progress, Recap & Records */}
      <div
        className="cyber-panel"
        style={{
          marginTop: '14px',
          padding: '14px',
          borderRadius: '8px',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.74rem', fontWeight: 800, color: '#34d399', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <CheckCircle2 size={14} /> PROOF OF PROGRESS (30D)
          </span>
          <button
            type="button"
            onClick={() => setIsRecapOpen(true)}
            className="btn-cyber-outline"
            style={{ fontSize: '0.7rem', minHeight: '32px', padding: '4px 10px', display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            <BarChart2 size={13} />
            <span>Weekly / Monthly Recap</span>
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, fontFamily: 'var(--font-mono)' }}>
          <div style={{ padding: 8, borderRadius: 6, background: 'rgba(16, 185, 129, 0.08)', border: '1px solid rgba(52, 211, 153, 0.25)' }}>
            <div style={{ fontSize: '0.62rem', color: '#34d399' }}>CAMERA VERIFIED</div>
            <div style={{ fontSize: '0.9rem', fontWeight: 800, color: '#fff' }}>
              {monthlyRecap.verifiedPercent}%
            </div>
          </div>
          <div style={{ padding: 8, borderRadius: 6, background: 'rgba(255, 255, 255, 0.03)', border: '1px solid rgba(255, 255, 255, 0.08)' }}>
            <div style={{ fontSize: '0.62rem', color: '#94a3b8' }}>MANUAL SETS</div>
            <div style={{ fontSize: '0.9rem', fontWeight: 800, color: '#fff' }}>
              {monthlyRecap.manualSets}
            </div>
          </div>
          <div style={{ padding: 8, borderRadius: 6, background: 'rgba(251, 191, 36, 0.08)', border: '1px solid rgba(251, 191, 36, 0.25)' }}>
            <div style={{ fontSize: '0.62rem', color: '#fbbf24' }}>BEST STREAK</div>
            <div style={{ fontSize: '0.9rem', fontWeight: 800, color: '#fff' }}>
              {fitnessProfile.longestStreak || fitnessProfile.currentStreak}D
            </div>
          </div>
        </div>

        {/* Personal Records & Shadow Army */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          <div style={{ padding: 10, borderRadius: 6, background: 'rgba(255, 255, 255, 0.025)', border: '1px solid rgba(255, 255, 255, 0.06)' }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.68rem', color: '#00f2ff', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 5, marginBottom: 6 }}>
              <Trophy size={12} /> PERSONAL RECORDS
            </div>
            {topRecords.length === 0 ? (
              <div style={{ fontSize: '0.72rem', color: 'var(--text-dim)' }}>
                Log sets to unlock PR badges.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4, fontFamily: 'var(--font-mono)', fontSize: '0.7rem' }}>
                {topRecords.map((rec) => (
                  <div key={rec.exerciseId} style={{ display: 'flex', justifyContent: 'space-between', color: '#e2e8f0' }}>
                    <span style={{ textTransform: 'capitalize' }}>{rec.exerciseId.replace(/_/g, ' ')}</span>
                    <span style={{ color: '#00f2ff', fontWeight: 700 }}>
                      {rec.bestWeight > 0 ? `${rec.bestWeight}kg × ${rec.bestReps}` : `${rec.bestReps} reps`}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <Link
            href="/monarch"
            style={{
              padding: 10,
              borderRadius: 6,
              background: 'rgba(139, 92, 246, 0.08)',
              border: '1px solid rgba(139, 92, 246, 0.25)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              textDecoration: 'none',
            }}
          >
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.68rem', color: '#c084fc', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 5 }}>
              <Crown size={12} /> SHADOW ARMY
            </div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.88rem', fontWeight: 800, color: '#fff', marginTop: 4 }}>
              {shadows.length} Extracted
            </div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.66rem', color: '#94a3b8' }}>
              {shadows.slice(0, 2).map((s) => s.name).join(', ') || 'Inspect Shadow Roster →'}
            </div>
          </Link>
        </div>
      </div>

      {/* Hunter Showcase Gallery */}
      <ShowcaseGallery />

      {/* Danger Zone: System Reset */}
      <div
        className="cyber-panel"
        style={{
          marginTop: '20px',
          padding: '14px',
          border: '1px solid rgba(255, 0, 51, 0.25)',
          background: 'rgba(255, 0, 51, 0.04)',
          borderRadius: '8px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
          <div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.74rem', fontWeight: 800, color: 'var(--crimson-accent)', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <AlertTriangle size={14} /> [ SYSTEM RESET // DANGER ZONE ]
            </div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.68rem', color: 'var(--text-dim)', marginTop: '2px' }}>
              Re-initializes hunter progression back to Level 1 E-Rank.
            </div>
          </div>

          {!showResetConfirm ? (
            <button
              type="button"
              onClick={() => setShowResetConfirm(true)}
              className="btn-cyber-outline"
              style={{ borderColor: 'rgba(255,0,51,0.5)', color: 'var(--crimson-accent)', fontSize: '0.72rem', minHeight: '34px', padding: '4px 12px' }}
            >
              <Trash2 size={12} style={{ marginRight: '4px' }} />
              RESET DATA_
            </button>
          ) : (
            <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
              <button
                type="button"
                onClick={() => setShowResetConfirm(false)}
                className="btn-cyber-outline"
                style={{ fontSize: '0.7rem', minHeight: '34px', padding: '4px 10px' }}
              >
                CANCEL
              </button>
              <button
                type="button"
                onClick={() => {
                  resetToDefaults();
                  setShowResetConfirm(false);
                }}
                className="btn-cyber-primary"
                style={{ background: 'var(--crimson-accent)', borderColor: 'var(--crimson-accent)', color: '#fff', fontSize: '0.7rem', minHeight: '34px', padding: '4px 12px' }}
              >
                CONFIRM WIPE
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Edit Hunter Name Modal */}
      <HunterProfileModal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        currentProfile={hunterProfile}
        defaultName={user.displayName}
        defaultLevel={user.level}
        defaultRank={user.rank}
        onSave={handleSaveHunterName}
        onSaveDetails={(details) => {
          setUser({ ...user, displayName: details.hunterName });
          setHunterProfile({
            id: user.uid,
            hunterName: details.hunterName,
            level: user.level,
            rank: user.rank,
            totalXp: user.xp,
            specialty: details.specialty,
            bio: details.bio,
            isPublic: details.isPublic,
          });
        }}
      />

      <RecapModal isOpen={isRecapOpen} onClose={() => setIsRecapOpen(false)} />
    </div>
  );
}
