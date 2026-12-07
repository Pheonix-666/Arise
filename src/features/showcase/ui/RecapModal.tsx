'use client';

import React, { useMemo, useState } from 'react';
import BottomSheet from '@/shared/ui/BottomSheet';
import { useStore } from '@/store/useStore';
import { buildRecapSummary, RecapPeriod } from '../domain/recap';
import { ShowcaseEvent } from '../domain/types';
import ShowcaseSheet from './ShowcaseSheet';
import { Flame, ShieldCheck, Share2, Swords, Trophy, Zap } from 'lucide-react';

interface RecapModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function RecapModal({ isOpen, onClose }: RecapModalProps) {
  const { user, fitnessProfile, sessions, quests } = useStore();
  const martialSessions = useStore((s) => s.martial.martialSessions);

  const [period, setPeriod] = useState<RecapPeriod>('week');
  const [shareEvent, setShareEvent] = useState<ShowcaseEvent | null>(null);

  const recap = useMemo(
    () =>
      buildRecapSummary({
        period,
        sessions,
        quests,
        martialSessions,
        user,
        fitnessProfile,
      }),
    [period, sessions, quests, martialSessions, user, fitnessProfile]
  );

  const handleShareRecap = () => {
    const today = new Date().toISOString().slice(0, 10);
    setShareEvent({
      id: `recap_${period}_${Date.now()}`,
      type: 'weekClear',
      timestamp: Date.now(),
      date: today,
      hunterName: user.displayName,
      rank: user.rank,
      level: user.level,
      verification: recap.cameraVerifiedSets > 0 ? 'camera' : 'manual',
      streakDays: recap.streakDays,
      xpEarned: recap.totalXpEarned,
      payload: {
        weekNumber: period === 'week' ? 7 : 30,
        programName: `${period === 'week' ? '7-Day' : '30-Day'} Athletic Recap`,
        totalXpEarned: recap.totalXpEarned,
      },
    });
  };

  return (
    <>
      <BottomSheet
        isOpen={isOpen}
        onClose={onClose}
        title={period === 'week' ? 'WEEKLY ATHLETIC RECAP' : 'MONTHLY ATHLETIC RECAP'}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14, color: '#e2e8f0' }}>
          {/* Period Toggle */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, padding: 4, borderRadius: 12, background: '#030508', border: '1px solid rgba(255,255,255,0.08)' }}>
            {(['week', 'month'] as RecapPeriod[]).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPeriod(p)}
                style={{
                  minHeight: 40,
                  borderRadius: 8,
                  border: period === p ? '1px solid rgba(0,242,255,0.4)' : '1px solid transparent',
                  background: period === p ? '#111722' : 'transparent',
                  color: period === p ? '#00f2ff' : '#94a3b8',
                  fontFamily: 'var(--font-mono)',
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {p === 'week' ? 'Last 7 Days' : 'Last 30 Days'}
              </button>
            ))}
          </div>

          {/* Wrapped Hero Card */}
          <div style={{ padding: 16, borderRadius: 16, background: '#030508', border: '1px solid rgba(0,242,255,0.28)', textAlign: 'center' }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: '#00f2ff', fontWeight: 700 }}>
              {user.displayName} · {recap.rank}-RANK · LV.{recap.level}
            </div>
            <div style={{ fontSize: 32, fontWeight: 800, color: '#ffffff', marginTop: 6, fontVariantNumeric: 'tabular-nums' }}>
              +{recap.totalXpEarned.toLocaleString()} XP
            </div>
            <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 4 }}>
              Dominant Attribute: <strong style={{ color: '#00f2ff' }}>{recap.topStat}</strong> · Streak{' '}
              <strong style={{ color: '#fbbf24' }}>{recap.streakDays}d</strong>
            </div>
          </div>

          {/* Key Stats Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8 }}>
            <div style={{ padding: 12, borderRadius: 12, background: '#0a0e14', border: '1px solid rgba(255,255,255,0.08)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: '#94a3b8' }}>
                <Swords size={13} style={{ color: '#00f2ff' }} /> Sessions
              </div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 20, fontWeight: 700, color: '#fff', marginTop: 4 }}>
                {recap.totalWorkouts + recap.totalMartial}
              </div>
              <div style={{ fontSize: 11, color: '#64748b' }}>
                {recap.totalWorkouts} gym/BW · {recap.totalMartial} martial
              </div>
            </div>

            <div style={{ padding: 12, borderRadius: 12, background: '#0a0e14', border: '1px solid rgba(255,255,255,0.08)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: '#94a3b8' }}>
                <Zap size={13} style={{ color: '#fbbf24' }} /> Total Output
              </div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 20, fontWeight: 700, color: '#fff', marginTop: 4 }}>
                {recap.totalReps} reps
              </div>
              <div style={{ fontSize: 11, color: '#64748b' }}>
                {recap.totalVolumeKg.toLocaleString()} kg lifted
              </div>
            </div>

            <div style={{ padding: 12, borderRadius: 12, background: '#0a0e14', border: '1px solid rgba(255,255,255,0.08)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: '#94a3b8' }}>
                <Trophy size={13} style={{ color: '#a855f7' }} /> Quests Cleared
              </div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 20, fontWeight: 700, color: '#fff', marginTop: 4 }}>
                {recap.questsCleared}
              </div>
            </div>

            <div style={{ padding: 12, borderRadius: 12, background: '#0a0e14', border: '1px solid rgba(16,185,129,0.28)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: '#6ee7b7' }}>
                <ShieldCheck size={13} /> Proof of Progress
              </div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 20, fontWeight: 700, color: '#34d399', marginTop: 4 }}>
                {recap.verifiedPercent}%
              </div>
              <div style={{ fontSize: 11, color: '#94a3b8' }}>
                {recap.cameraVerifiedSets} optical · {recap.manualSets} manual
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleShareRecap}
            style={{
              width: '100%',
              minHeight: 48,
              borderRadius: 12,
              border: 'none',
              background: '#00f2ff',
              color: '#030508',
              fontSize: 14,
              fontWeight: 700,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              cursor: 'pointer',
            }}
          >
            <Share2 size={16} />
            <span>Share {period === 'week' ? 'Weekly' : 'Monthly'} Recap Card</span>
          </button>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, fontSize: 11, color: '#64748b' }}>
            <Flame size={12} style={{ color: '#fbbf24' }} />
            <span>Train → Progress → Earn → Showcase → Inspire</span>
          </div>
        </div>
      </BottomSheet>

      <ShowcaseSheet
        isOpen={Boolean(shareEvent)}
        onClose={() => setShareEvent(null)}
        event={shareEvent}
      />
    </>
  );
}
