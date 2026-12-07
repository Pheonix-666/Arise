'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useStore, resolveProgramById } from '@/store/useStore';
import { RecapModal } from '@/features/showcase';
import {
  Swords,
  Flame,
  CheckCircle2,
  Circle,
  Play,
  ArrowRight,
  Trophy,
  Crown,
  BarChart2,
} from 'lucide-react';

export default function MainPage() {
  const router = useRouter();
  const [recapOpen, setRecapOpen] = useState(false);
  const {
    quests,
    fitnessProfile,
    customPrograms,
    startWorkout,
    completeQuest,
  } = useStore();

  // Active workout program day
  const activeProgram = resolveProgramById(fitnessProfile.activeProgramId, customPrograms);
  const currentDay = activeProgram
    ? activeProgram.days[fitnessProfile.currentProgramDayIndex % activeProgram.days.length]
    : null;

  // Daily quests stats
  const completedCount = quests.filter((q) => q.completed).length;

  // Streak calculation
  const streak = fitnessProfile.currentStreak || 1;
  const shadowCount = fitnessProfile.shadowRoster?.length || 0;

  const handleStartWorkout = () => {
    if (activeProgram && currentDay) {
      startWorkout(activeProgram.id, currentDay.name);
      router.push('/missions/raid');
    } else {
      router.push('/missions');
    }
  };

  return (
    <div className="hub-container">
      {/* 1. Compact Native App Summary Bar */}
      <div className="hub-header-group">
        <div className="hub-header-row">
          <h1 className="hub-title">Training Hub</h1>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              type="button"
              onClick={() => setRecapOpen(true)}
              className="hub-link-inline"
              style={{
                background: 'rgba(0, 242, 255, 0.1)',
                border: '1px solid rgba(0, 242, 255, 0.35)',
                color: '#00f2ff',
                padding: '5px 10px',
                borderRadius: 8,
                cursor: 'pointer',
                fontSize: 12,
                fontWeight: 700,
              }}
            >
              <BarChart2 size={13} />
              <span>Recap</span>
            </button>
            <span className="hub-date">
              {new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
            </span>
          </div>
        </div>

        {/* Quick Hunter Metric Strip */}
        <div className="hub-metrics-grid">
          <div className="hub-metric-card">
            <div className="hub-metric-label">Streak</div>
            <div className="hub-metric-value">
              <Flame size={16} strokeWidth={1.6} style={{ color: '#fbbf24', flexShrink: 0 }} />
              <span>{streak}d</span>
            </div>
          </div>

          <div className="hub-metric-card">
            <div className="hub-metric-label">Gate raids</div>
            <div className="hub-metric-value">
              <Swords size={16} strokeWidth={1.6} style={{ color: '#00f2ff', flexShrink: 0 }} />
              <span>{fitnessProfile.totalSessionsLogged || 0}</span>
            </div>
          </div>

          <Link href="/monarch" className="hub-metric-card">
            <div className="hub-metric-label">Shadows</div>
            <div className="hub-metric-value">
              <Crown size={16} strokeWidth={1.6} style={{ color: '#8b5cf6', flexShrink: 0 }} />
              <span>{shadowCount}</span>
            </div>
          </Link>
        </div>
      </div>

      {/* 2. Today's Hero Gate Workout Card */}
      <div className="hub-hero-card">
        <div className="hub-hero-meta">
          <span className="hub-hero-tier">
            {activeProgram ? `${activeProgram.tier} tier gate` : 'Training directive'}
          </span>
          <span className="hub-hero-count">
            {currentDay?.isRestDay ? 'Rest day' : `${currentDay?.exercises.length || 0} exercises`}
          </span>
        </div>

        <h2 className="hub-hero-title">
          {activeProgram && currentDay ? `${activeProgram.name}: ${currentDay.name}` : 'Recommended Training Gate'}
        </h2>
        <p className="hub-hero-desc">
          {currentDay?.isRestDay
            ? 'Scheduled recovery day. Focus on light mobility and hydration.'
            : 'Complete gate encounters to log sets and earn STR and VIT progression.'}
        </p>

        <div className="hub-hero-actions">
          <button
            type="button"
            onClick={handleStartWorkout}
            className="hub-btn-primary"
          >
            <Play size={16} fill="currentColor" />
            <span>{currentDay?.isRestDay ? 'Review gate' : 'Start gate'}</span>
          </button>

          <Link href="/missions" className="hub-btn-secondary">
            All gates
          </Link>
        </div>
      </div>

      {/* 3. Today's Daily Quests Preview */}
      <div className="hub-section-card">
        <div className="hub-section-header">
          <div className="hub-section-title-group">
            <span className="hub-section-title">Daily quests</span>
            <span className="hub-section-count">
              {completedCount}/{quests.length}
            </span>
          </div>
          <Link href="/daily" className="hub-link-inline">
            <span>View all</span>
            <ArrowRight size={14} strokeWidth={1.6} />
          </Link>
        </div>

        {quests.length === 0 ? (
          <div className="hub-empty-note">
            No active quests. Open Quests to add daily objectives.
          </div>
        ) : (
          <div className="hub-quest-list">
            {quests.slice(0, 3).map((quest) => (
              <button
                type="button"
                key={quest.id}
                onClick={() => !quest.completed && completeQuest(quest.id)}
                disabled={quest.completed}
                className={`hub-quest-row ${quest.completed ? 'is-done' : ''}`}
              >
                <div className="hub-quest-left">
                  {quest.completed ? (
                    <CheckCircle2 size={16} strokeWidth={1.6} style={{ color: '#34d399', flexShrink: 0 }} />
                  ) : (
                    <Circle size={16} strokeWidth={1.6} style={{ color: '#94a3b8', flexShrink: 0 }} />
                  )}
                  <span className="hub-quest-title">{quest.title}</span>
                </div>
                <span className="hub-quest-xp">
                  +{quest.difficulty === 'S' ? 200 : 50} XP
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* 4. Quick Training Shortcuts */}
      <div className="hub-shortcuts-grid">
        <Link href="/martial" className="hub-shortcut-card">
          <div className="hub-shortcut-top">
            <Flame size={16} strokeWidth={1.6} style={{ color: '#94a3b8' }} />
            <ArrowRight size={14} strokeWidth={1.6} style={{ color: '#64748b' }} />
          </div>
          <div>
            <div className="hub-shortcut-title">Combat arts</div>
            <div className="hub-shortcut-sub">Boxing and kicks</div>
          </div>
        </Link>

        <Link href="/arena" className="hub-shortcut-card">
          <div className="hub-shortcut-top">
            <Trophy size={16} strokeWidth={1.6} style={{ color: '#94a3b8' }} />
            <ArrowRight size={14} strokeWidth={1.6} style={{ color: '#64748b' }} />
          </div>
          <div>
            <div className="hub-shortcut-title">Hunter Arena</div>
            <div className="hub-shortcut-sub">Feed, trials &amp; guilds</div>
          </div>
        </Link>
      </div>

      <RecapModal isOpen={recapOpen} onClose={() => setRecapOpen(false)} />
    </div>
  );
}
